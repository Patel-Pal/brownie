import mongoose from "mongoose";
import { DomainError } from "@/lib/errors";
import { connectDB } from "@/lib/mongodb";
import { invalidateMenuCache } from "@/lib/redis";
import type { CategoryInput, CategoryUpdateInput } from "@/lib/validations/menu";
import { Category, Product } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import { mapCategory } from "@/services/mappers";
import type { CategoryDTO, SessionUser } from "@/types";
import { slugify } from "@/utils/slug";

interface AuditContext {
  actor: SessionUser;
  ipAddress?: string;
}

async function generateUniqueCategorySlug(name: string, excludeId?: string): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  let suffix = 2;
  while (
    await Category.exists({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

/** Category names must be unique among active categories (case-insensitive). */
async function assertUniqueName(name: string, excludeId?: string): Promise<void> {
  const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exists = await Category.exists({
    name: new RegExp(`^${escaped}$`, "i"),
    deletedAt: null,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
  if (exists) {
    throw new DomainError("CATEGORY_NAME_EXISTS", `A category named "${name.trim()}" already exists.`, 409);
  }
}

export async function listCategoriesAdmin(): Promise<CategoryDTO[]> {
  await connectDB();
  const [categories, counts] = await Promise.all([
    Category.find({ deletedAt: null }).sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { deletedAt: null } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return categories.map((c) => mapCategory(c, countMap.get(c._id.toString()) ?? 0));
}

export async function createCategory(
  input: CategoryInput,
  { actor, ipAddress }: AuditContext
): Promise<CategoryDTO> {
  await connectDB();
  await assertUniqueName(input.name);
  const slug = await generateUniqueCategorySlug(input.name);

  const doc = await Category.create({
    name: input.name,
    slug,
    description: input.description,
    image: input.image || undefined,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
  });

  await invalidateMenuCache();
  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "category.created",
    entityType: "Category",
    entityId: doc._id.toString(),
    metadata: { name: doc.name },
    ipAddress,
  });

  return mapCategory(doc.toObject(), 0);
}

export async function updateCategory(
  id: string,
  input: CategoryUpdateInput,
  { actor, ipAddress }: AuditContext
): Promise<CategoryDTO> {
  await connectDB();
  if (input.name !== undefined) await assertUniqueName(input.name, id);

  const set: Record<string, unknown> = { ...input };
  if (input.image !== undefined) set.image = input.image || null;

  const doc = await Category.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: set },
    { returnDocument: "after" }
  );
  if (!doc) throw new DomainError("NOT_FOUND", "Category not found.", 404);

  const productCount = await Product.countDocuments({ category: id, deletedAt: null });

  await invalidateMenuCache();
  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "category.updated",
    entityType: "Category",
    entityId: id,
    metadata: { changes: Object.keys(input) },
    ipAddress,
  });

  return mapCategory(doc.toObject(), productCount);
}

export async function deleteCategory(id: string, { actor, ipAddress }: AuditContext): Promise<void> {
  await connectDB();

  const productCount = await Product.countDocuments({ category: id, deletedAt: null });
  if (productCount > 0) {
    throw new DomainError(
      "CATEGORY_IN_USE",
      `This category still has ${productCount} product(s). Move or delete them first.`,
      409
    );
  }

  const doc = await Category.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: { deletedAt: new Date(), isActive: false } },
    { returnDocument: "after" }
  );
  if (!doc) throw new DomainError("NOT_FOUND", "Category not found.", 404);

  await invalidateMenuCache();
  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "category.deleted",
    entityType: "Category",
    entityId: id,
    metadata: { name: doc.name },
    ipAddress,
  });
}
