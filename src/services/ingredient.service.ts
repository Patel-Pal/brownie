import crypto from "crypto";
import mongoose from "mongoose";
import { INGREDIENT_SKU_PREFIX, type IngredientCategory } from "@/constants/inventory";
import { DomainError } from "@/lib/errors";
import { runInTransaction } from "@/lib/db-transaction";
import { connectDB } from "@/lib/mongodb";
import { CACHE_KEYS, CACHE_TTL, cacheGet, cacheSet, invalidateIngredientsCache } from "@/lib/redis";
import { roundQuantity, formatStock } from "@/lib/units";
import type {
  IngredientCreateInput,
  IngredientUpdateInput,
  StockAdjustmentInput,
} from "@/lib/validations/inventory";
import { Ingredient, InventoryTransaction, Recipe } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import {
  mapIngredient,
  mapTransaction,
  type IngredientSource,
  type TransactionSource,
} from "@/services/mappers";
import type { IngredientDTO, InventoryTransactionDTO, InventoryTransactionType, SessionUser } from "@/types";

interface AuditContext {
  actor: SessionUser;
  ipAddress?: string;
}

async function resolveSku(
  requested: string | undefined,
  category: IngredientCategory,
  excludeId?: string
): Promise<string> {
  const excludeClause = excludeId ? { _id: { $ne: excludeId } } : {};

  if (requested) {
    const sku = requested.trim().toUpperCase();
    const taken = await Ingredient.exists({ sku, ...excludeClause });
    if (taken) throw new DomainError("SKU_EXISTS", `SKU ${sku} is already in use.`, 409);
    return sku;
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = `${INGREDIENT_SKU_PREFIX[category]}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;
    const taken = await Ingredient.exists({ sku: candidate });
    if (!taken) return candidate;
  }
  throw new DomainError("SKU_GENERATION_FAILED", "Could not generate a unique SKU. Please enter one.", 500);
}

function parseExpiry(value: string | undefined): Date | null {
  return value ? new Date(value) : null;
}

export async function listIngredients(): Promise<IngredientDTO[]> {
  await connectDB();

  const cached = await cacheGet<IngredientDTO[]>(CACHE_KEYS.INGREDIENTS_LIST);
  if (cached) return cached;

  const now = new Date();
  const docs = await Ingredient.find({ deletedAt: null })
    .sort({ name: 1 })
    .select("-__v")
    .lean();
  const result = docs.map((d) => mapIngredient(d as unknown as IngredientSource, now));

  await cacheSet(CACHE_KEYS.INGREDIENTS_LIST, result, CACHE_TTL.INGREDIENTS_LIST);
  return result;
}

export async function getIngredientDTO(id: string): Promise<IngredientDTO | null> {
  await connectDB();
  const doc = await Ingredient.findOne({ _id: id, deletedAt: null }).lean();
  if (!doc) return null;
  return mapIngredient(doc as unknown as IngredientSource);
}

export async function createIngredient(
  input: IngredientCreateInput,
  { actor, ipAddress }: AuditContext
): Promise<IngredientDTO> {
  await connectDB();
  const sku = await resolveSku(input.sku, input.category);

  const created = await runInTransaction(async (session) => {
    const [doc] = await Ingredient.create(
      [
        {
          name: input.name,
          sku,
          category: input.category,
          unit: input.unit,
          currentStock: input.openingStock,
          minimumStock: input.minimumStock,
          purchasePrice: input.purchasePrice,
          supplierName: input.supplierName,
          expiryDate: parseExpiry(input.expiryDate),
        },
      ],
      { session }
    );

    if (input.openingStock > 0) {
      await InventoryTransaction.create(
        [
          {
            ingredient: doc._id,
            type: "opening_stock",
            quantity: input.openingStock,
            quantityBefore: 0,
            quantityAfter: input.openingStock,
            unitCost: input.purchasePrice,
            notes: "Opening stock recorded on creation",
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
          },
        ],
        { session }
      );
    }
    return doc;
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "ingredient.created",
    entityType: "Ingredient",
    entityId: created._id.toString(),
    metadata: { name: created.name, sku, openingStock: input.openingStock },
    ipAddress,
  });

  await invalidateIngredientsCache();
  return mapIngredient(created.toObject());
}

export async function updateIngredient(
  id: string,
  input: IngredientUpdateInput,
  { actor, ipAddress }: AuditContext
): Promise<IngredientDTO> {
  await connectDB();

  const existing = await Ingredient.findOne({ _id: id, deletedAt: null });
  if (!existing) throw new DomainError("NOT_FOUND", "Ingredient not found.", 404);

  const set: Record<string, unknown> = {};
  if (input.name !== undefined) set.name = input.name;
  if (input.category !== undefined) set.category = input.category;
  if (input.minimumStock !== undefined) set.minimumStock = input.minimumStock;
  if (input.purchasePrice !== undefined) set.purchasePrice = input.purchasePrice;
  if (input.supplierName !== undefined) set.supplierName = input.supplierName;
  if (input.expiryDate !== undefined) set.expiryDate = parseExpiry(input.expiryDate);
  if (input.sku !== undefined && input.sku.trim()) {
    set.sku = await resolveSku(input.sku, existing.category, id);
  }

  const updated = await Ingredient.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: set },
    { returnDocument: "after" }
  );
  if (!updated) throw new DomainError("NOT_FOUND", "Ingredient not found.", 404);

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "ingredient.updated",
    entityType: "Ingredient",
    entityId: id,
    metadata: { changes: Object.keys(set) },
    ipAddress,
  });

  await invalidateIngredientsCache();
  return mapIngredient(updated.toObject());
}

export async function deleteIngredient(id: string, { actor, ipAddress }: AuditContext): Promise<void> {
  await connectDB();

  const usedIn = await Recipe.countDocuments({ "lines.ingredient": id, deletedAt: null });
  if (usedIn > 0) {
    throw new DomainError(
      "INGREDIENT_IN_USE",
      `This ingredient is used in ${usedIn} recipe(s). Remove it from those recipes first.`,
      409
    );
  }

  const doc = await Ingredient.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!doc) throw new DomainError("NOT_FOUND", "Ingredient not found.", 404);

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "ingredient.deleted",
    entityType: "Ingredient",
    entityId: id,
    metadata: { name: doc.name, sku: doc.sku },
    ipAddress,
  });

  await invalidateIngredientsCache();
}

function movementFor(input: StockAdjustmentInput): {
  type: InventoryTransactionType;
  delta: number;
} {
  switch (input.type) {
    case "purchase":
      return { type: "purchase", delta: input.quantity };
    case "adjustment_increase":
      return { type: "adjustment", delta: input.quantity };
    case "adjustment_decrease":
      return { type: "adjustment", delta: -input.quantity };
    case "wastage":
      return { type: "wastage", delta: -input.quantity };
  }
}

/**
 * Applies a manual stock movement inside a transaction.
 * The update is guarded by the expected current stock (optimistic concurrency) and
 * stock can never drop below zero.
 */
export async function adjustIngredientStock(
  id: string,
  input: StockAdjustmentInput,
  { actor, ipAddress }: AuditContext
): Promise<IngredientDTO> {
  await connectDB();
  const { type, delta } = movementFor(input);

  const updated = await runInTransaction(async (session) => {
    const existing = await Ingredient.findOne({ _id: id, deletedAt: null }).session(session);
    if (!existing) throw new DomainError("NOT_FOUND", "Ingredient not found.", 404);

    const before = existing.currentStock;
    const after = roundQuantity(before + delta);
    if (after < 0) {
      throw new DomainError(
        "INSUFFICIENT_STOCK",
        `Only ${formatStock(before, existing.unit)} in stock. Cannot remove ${formatStock(input.quantity, existing.unit)}.`,
        422
      );
    }

    const set: Record<string, unknown> = { currentStock: after };
    if (type === "purchase" && input.unitCost > 0) set.purchasePrice = input.unitCost;

    const doc = await Ingredient.findOneAndUpdate(
      { _id: id, deletedAt: null, currentStock: before },
      { $set: set },
      { returnDocument: "after", session }
    );
    if (!doc) {
      throw new DomainError("STOCK_CONFLICT", "Stock changed while updating. Please retry.", 409);
    }

    await InventoryTransaction.create(
      [
        {
          ingredient: existing._id,
          type,
          quantity: roundQuantity(delta),
          quantityBefore: before,
          quantityAfter: after,
          unitCost: input.unitCost,
          referenceType: "manual",
          notes: input.notes,
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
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
    action: `inventory.${input.type}`,
    entityType: "Ingredient",
    entityId: id,
    metadata: { quantity: input.quantity, delta, newStock: updated.currentStock },
    ipAddress,
  });

  await invalidateIngredientsCache();
  return mapIngredient(updated.toObject());
}

export async function listIngredientTransactions(
  ingredientId: string,
  limit = 50
): Promise<InventoryTransactionDTO[]> {
  await connectDB();
  if (!mongoose.isValidObjectId(ingredientId)) return [];
  const docs = await InventoryTransaction.find({ ingredient: ingredientId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return docs.map((d) => mapTransaction(d as unknown as TransactionSource));
}
