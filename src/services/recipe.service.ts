import mongoose, { type ClientSession } from "mongoose";
import { DomainError } from "@/lib/errors";
import { runInTransaction } from "@/lib/db-transaction";
import { connectDB } from "@/lib/mongodb";
import { CACHE_KEYS, CACHE_TTL, cacheGet, cacheSet, invalidateRecipeCache } from "@/lib/redis";
import { isSameFamily, UNIT_META, type UnitCode } from "@/lib/units";
import type { RecipeInput, RecipeLineInput, RecipeUpdateInput } from "@/lib/validations/recipe";
import { Ingredient, Product, Recipe } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import { mapRecipe, type IngredientSource, type RecipeSource } from "@/services/mappers";
import type { RecipeDTO, SessionUser } from "@/types";

interface AuditContext {
  actor: SessionUser;
  ipAddress?: string;
}

/** Validates recipe lines against active ingredients and returns them keyed by id. */
async function validateRecipeLines(lines: RecipeLineInput[]): Promise<Map<string, IngredientSource>> {
  const ids = new Set<string>();
  for (const line of lines) {
    if (ids.has(line.ingredientId)) {
      throw new DomainError(
        "DUPLICATE_INGREDIENT",
        "Each ingredient can only appear once in a recipe. Adjust its quantity instead.",
        422
      );
    }
    ids.add(line.ingredientId);
  }

  const docs = await Ingredient.find({ _id: { $in: [...ids] }, deletedAt: null }).lean();
  const map = new Map<string, IngredientSource>(
    docs.map((d) => [d._id.toString(), d as unknown as IngredientSource])
  );

  for (const line of lines) {
    const ingredient = map.get(line.ingredientId);
    if (!ingredient) {
      throw new DomainError("INGREDIENT_NOT_FOUND", "An ingredient in this recipe no longer exists.", 422);
    }
    if (!isSameFamily(line.unit, ingredient.unit as UnitCode)) {
      throw new DomainError(
        "UNIT_MISMATCH",
        `${ingredient.name} is stocked in ${UNIT_META[ingredient.unit as UnitCode].label}. Choose a compatible unit.`,
        422
      );
    }
  }

  return map;
}

async function loadIngredientMap(ids: string[]): Promise<Map<string, IngredientSource>> {
  const docs = await Ingredient.find({ _id: { $in: ids } }).lean();
  return new Map(docs.map((d) => [d._id.toString(), d as unknown as IngredientSource]));
}

async function fetchRecipeDTOs(filter: Record<string, unknown>): Promise<RecipeDTO[]> {
  const recipes = await Recipe.find(filter)
    .sort({ isDefault: -1, name: 1 })
    .lean();

  const ingredientIds = Array.from(
    new Set(recipes.flatMap((r) => r.lines.map((l) => l.ingredient.toString())))
  );
  const productIds = Array.from(new Set(recipes.map((r) => r.product.toString())));

  const [ingredientMap, products] = await Promise.all([
    loadIngredientMap(ingredientIds),
    Product.find({ _id: { $in: productIds } }, { name: 1 }).lean(),
  ]);
  const productNames = new Map(products.map((p) => [p._id.toString(), p.name]));

  return recipes.map((r) =>
    mapRecipe(
      r as unknown as RecipeSource,
      ingredientMap,
      productNames.get(r.product.toString()) ?? "Unknown product"
    )
  );
}

export async function listRecipes(productId?: string): Promise<RecipeDTO[]> {
  await connectDB();
  const filter: Record<string, unknown> = { deletedAt: null };
  if (productId) {
    if (!mongoose.isValidObjectId(productId)) return [];
    filter.product = productId;

    // Cache per-product recipe lists (most common usage pattern)
    const cacheKey = CACHE_KEYS.RECIPES_BY_PRODUCT(productId);
    const cached = await cacheGet<RecipeDTO[]>(cacheKey);
    if (cached) return cached;

    const result = await fetchRecipeDTOs(filter);
    await cacheSet(cacheKey, result, CACHE_TTL.RECIPES_BY_PRODUCT);
    return result;
  }

  return fetchRecipeDTOs(filter);
}

export async function getRecipe(id: string): Promise<RecipeDTO | null> {
  await connectDB();
  const [dto] = await fetchRecipeDTOs({ _id: id, deletedAt: null });
  return dto ?? null;
}

/** Keeps exactly one default recipe per product when any active recipe exists. */
async function ensureDefaultRecipe(productId: mongoose.Types.ObjectId, session: ClientSession): Promise<void> {
  const hasDefault = await Recipe.exists({ product: productId, deletedAt: null, isDefault: true }).session(session);
  if (hasDefault) return;

  const next = await Recipe.findOne({ product: productId, deletedAt: null })
    .sort({ updatedAt: -1 })
    .session(session);
  if (next) {
    await Recipe.updateOne({ _id: next._id }, { $set: { isDefault: true } }, { session });
  }
}

export async function createRecipe(
  input: RecipeInput,
  { actor, ipAddress }: AuditContext
): Promise<RecipeDTO> {
  await connectDB();

  const product = await Product.findOne({ _id: input.productId, deletedAt: null }, { name: 1 }).lean();
  if (!product) throw new DomainError("PRODUCT_NOT_FOUND", "Select a valid product.", 422);

  const ingredientMap = await validateRecipeLines(input.lines);

  const existingCount = await Recipe.countDocuments({ product: input.productId, deletedAt: null });
  const makeDefault = input.isDefault || existingCount === 0;
  const productObjectId = new mongoose.Types.ObjectId(input.productId);

  const created = await runInTransaction(async (session) => {
    if (makeDefault) {
      await Recipe.updateMany(
        { product: productObjectId, deletedAt: null, isDefault: true },
        { $set: { isDefault: false } },
        { session }
      );
    }

    const [doc] = await Recipe.create(
      [
        {
          product: productObjectId,
          name: input.name,
          batchYield: input.batchYield,
          notes: input.notes,
          isDefault: makeDefault,
          lines: input.lines.map((l) => ({
            ingredient: new mongoose.Types.ObjectId(l.ingredientId),
            quantity: l.quantity,
            unit: l.unit,
          })),
          version: 1,
          createdBy: actor.id,
          updatedBy: actor.id,
        },
      ],
      { session }
    );
    return doc;
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "recipe.created",
    entityType: "Recipe",
    entityId: created._id.toString(),
    metadata: { product: product.name, name: input.name, batchYield: input.batchYield },
    ipAddress,
  });

  await invalidateRecipeCache(input.productId);
  return mapRecipe(created.toObject() as unknown as RecipeSource, ingredientMap, product.name);
}

export async function updateRecipe(
  id: string,
  input: RecipeUpdateInput,
  { actor, ipAddress }: AuditContext
): Promise<RecipeDTO> {
  await connectDB();

  const existing = await Recipe.findOne({ _id: id, deletedAt: null });
  if (!existing) throw new DomainError("NOT_FOUND", "Recipe not found.", 404);

  if (input.lines) await validateRecipeLines(input.lines);

  await runInTransaction(async (session) => {
    const set: Record<string, unknown> = {
      updatedBy: actor.id,
      version: existing.version + 1,
    };
    if (input.name !== undefined) set.name = input.name;
    if (input.batchYield !== undefined) set.batchYield = input.batchYield;
    if (input.notes !== undefined) set.notes = input.notes;
    if (input.lines !== undefined) {
      set.lines = input.lines.map((l) => ({
        ingredient: new mongoose.Types.ObjectId(l.ingredientId),
        quantity: l.quantity,
        unit: l.unit,
      }));
    }

    if (input.isDefault === true) {
      await Recipe.updateMany(
        { product: existing.product, deletedAt: null, _id: { $ne: existing._id }, isDefault: true },
        { $set: { isDefault: false } },
        { session }
      );
      set.isDefault = true;
    } else if (input.isDefault === false && existing.isDefault) {
      set.isDefault = false;
    }

    await Recipe.updateOne({ _id: id }, { $set: set }, { session });

    if (input.isDefault === false && existing.isDefault) {
      await ensureDefaultRecipe(existing.product, session);
    }
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "recipe.modified",
    entityType: "Recipe",
    entityId: id,
    metadata: { changes: Object.keys(input), version: existing.version + 1 },
    ipAddress,
  });

  await invalidateRecipeCache(existing.product.toString());
  const dto = await getRecipe(id);
  if (!dto) throw new DomainError("NOT_FOUND", "Recipe not found.", 404);
  return dto;
}

export async function deleteRecipe(id: string, { actor, ipAddress }: AuditContext): Promise<void> {
  await connectDB();

  const existing = await Recipe.findOne({ _id: id, deletedAt: null });
  if (!existing) throw new DomainError("NOT_FOUND", "Recipe not found.", 404);

  await runInTransaction(async (session) => {
    await Recipe.updateOne(
      { _id: id },
      { $set: { deletedAt: new Date(), isDefault: false, updatedBy: actor.id } },
      { session }
    );
    if (existing.isDefault) {
      await ensureDefaultRecipe(existing.product, session);
    }
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "recipe.deleted",
    entityType: "Recipe",
    entityId: id,
    metadata: { name: existing.name },
    ipAddress,
  });

  await invalidateRecipeCache(existing.product.toString());
}
