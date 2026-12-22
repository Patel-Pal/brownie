import mongoose from "mongoose";
import { DomainError } from "@/lib/errors";
import { connectDB } from "@/lib/mongodb";
import { CACHE_KEYS, CACHE_TTL, cacheGet, cacheSet, invalidateMenuCache } from "@/lib/redis";
import type { ProductInput, ProductUpdateInput } from "@/lib/validations/menu";
import { Category, Product, Recipe } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import { mapProduct, type ProductSource } from "@/services/mappers";
import type { ProductDTO, SessionUser } from "@/types";
import { slugify } from "@/utils/slug";

interface AuditContext {
  actor: SessionUser;
  ipAddress?: string;
}

async function generateUniqueProductSlug(name: string, excludeId?: string): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  let suffix = 2;
  while (
    await Product.exists({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function normalizeImages(images: string[] | undefined): string[] | undefined {
  return images?.map((img) => img.trim()).filter(Boolean);
}

function normalizeTags(tags: string[] | undefined): string[] | undefined {
  if (!tags) return undefined;
  return Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean)));
}

async function assertCategoryExists(categoryId: string): Promise<void> {
  const exists = await Category.exists({ _id: categoryId, deletedAt: null });
  if (!exists) {
    throw new DomainError("CATEGORY_NOT_FOUND", "Select a valid, active category.", 422);
  }
}

/** Loads a single product with category info and recipe count, mapped to the DTO. */
export async function getProductDTO(id: string): Promise<ProductDTO | null> {
  await connectDB();
  const doc = await Product.findOne({ _id: id, deletedAt: null })
    .populate("category", "name slug")
    .lean();
  if (!doc) return null;
  const recipeCount = await Recipe.countDocuments({ product: id, deletedAt: null });
  return mapProduct(doc as unknown as ProductSource, recipeCount);
}

export async function listProductsAdmin(): Promise<ProductDTO[]> {
  await connectDB();

  const cached = await cacheGet<ProductDTO[]>(CACHE_KEYS.PRODUCTS_ADMIN);
  if (cached) return cached;

  const [products, counts] = await Promise.all([
    Product.find({ deletedAt: null })
      .populate("category", "name slug")
      .sort({ isFeatured: -1, name: 1 })
      // description must be loaded: the admin Edit dialog is pre-filled from this list.
      .select("-__v")
      .lean(),
    Recipe.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { deletedAt: null } },
      { $group: { _id: "$product", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  const result = products.map((p) =>
    mapProduct(
      p as unknown as ProductSource,
      countMap.get((p._id as mongoose.Types.ObjectId).toString()) ?? 0
    )
  );

  await cacheSet(CACHE_KEYS.PRODUCTS_ADMIN, result, CACHE_TTL.PRODUCTS_ADMIN);
  return result;
}

export async function createProduct(
  input: ProductInput,
  { actor, ipAddress }: AuditContext
): Promise<ProductDTO> {
  await connectDB();
  await assertCategoryExists(input.categoryId);

  const slug = await generateUniqueProductSlug(input.name);
  const doc = await Product.create({
    name: input.name,
    slug,
    category: input.categoryId,
    shortDescription: input.shortDescription,
    description: input.description,
    price: input.price,
    images: normalizeImages(input.images) ?? [],
    variations: input.variations,
    dietaryType: input.dietaryType,
    isAvailable: input.isAvailable,
    isFeatured: input.isFeatured,
    isBestSeller: input.isBestSeller,
    tags: normalizeTags(input.tags) ?? [],
    preparationTimeMins: input.preparationTimeMins,
  });

  await invalidateMenuCache();
  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "product.created",
    entityType: "Product",
    entityId: doc._id.toString(),
    metadata: { name: doc.name, price: doc.price },
    ipAddress,
  });

  const dto = await getProductDTO(doc._id.toString());
  if (!dto) throw new DomainError("NOT_FOUND", "Product could not be loaded after creation.", 500);
  return dto;
}

export async function updateProduct(
  id: string,
  input: ProductUpdateInput,
  { actor, ipAddress }: AuditContext
): Promise<ProductDTO> {
  await connectDB();

  const existing = await Product.findOne({ _id: id, deletedAt: null }).lean();
  if (!existing) throw new DomainError("NOT_FOUND", "Product not found.", 404);

  if (input.categoryId) await assertCategoryExists(input.categoryId);

  const { categoryId, images, tags, ...rest } = input;
  const set: Record<string, unknown> = { ...rest };
  if (categoryId) set.category = categoryId;
  if (images !== undefined) set.images = normalizeImages(images) ?? [];
  if (tags !== undefined) set.tags = normalizeTags(tags) ?? [];

  await Product.updateOne({ _id: id }, { $set: set });

  await invalidateMenuCache();

  const priceChanged = input.price !== undefined && input.price !== existing.price;
  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: priceChanged ? "product.price_changed" : "product.updated",
    entityType: "Product",
    entityId: id,
    metadata: {
      changes: Object.keys(input),
      ...(priceChanged ? { previousPrice: existing.price, newPrice: input.price } : {}),
    },
    ipAddress,
  });

  const dto = await getProductDTO(id);
  if (!dto) throw new DomainError("NOT_FOUND", "Product not found.", 404);
  return dto;
}

export async function deleteProduct(id: string, { actor, ipAddress }: AuditContext): Promise<void> {
  await connectDB();

  const doc = await Product.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: { deletedAt: new Date(), isAvailable: false, isFeatured: false, isBestSeller: false } },
    { returnDocument: "after" }
  );
  if (!doc) throw new DomainError("NOT_FOUND", "Product not found.", 404);

  await invalidateMenuCache();
  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "product.deleted",
    entityType: "Product",
    entityId: id,
    metadata: { name: doc.name },
    ipAddress,
  });
}
