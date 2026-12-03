import mongoose from "mongoose";
import { DomainError } from "@/lib/errors";
import { connectDB } from "@/lib/mongodb";
import { hasPermission } from "@/lib/permissions";
import { emitNotification } from "@/lib/socket/hub";
import type { KitchenIngredientReportInput } from "@/lib/validations/order";
import { AuditLog, Ingredient } from "@/models";
import { mapKitchenReport, type KitchenReportSource } from "@/services/mappers";
import type { KitchenIngredientReportDTO, SessionUser } from "@/types";

export const INGREDIENT_REPORT_ACTION = "kitchen.ingredient_unavailable";

interface KitchenContext {
  actor: SessionUser;
  ipAddress?: string;
}

function assertKitchenAccess(actor: SessionUser): void {
  if (!hasPermission(actor, "orders:kitchen_view")) {
    throw new DomainError("FORBIDDEN", "Only kitchen staff can report ingredient shortages.", 403);
  }
}

/**
 * Chef reports an ingredient that cannot be used right now. The report is stored in the audit
 * trail and pushed to admin and the kitchen as a live notification.
 */
export async function reportIngredientUnavailable(
  input: KitchenIngredientReportInput,
  { actor, ipAddress }: KitchenContext
): Promise<KitchenIngredientReportDTO> {
  await connectDB();
  assertKitchenAccess(actor);

  const ingredient = await Ingredient.findOne({ _id: input.ingredientId, deletedAt: null }).lean();
  if (!ingredient) {
    throw new DomainError("INGREDIENT_NOT_FOUND", "Ingredient not found.", 404);
  }

  const doc = await AuditLog.create({
    actorId: mongoose.isValidObjectId(actor.id) ? new mongoose.Types.ObjectId(actor.id) : undefined,
    actorName: actor.name,
    actorRole: actor.role,
    action: INGREDIENT_REPORT_ACTION,
    entityType: "Ingredient",
    entityId: ingredient._id.toString(),
    metadata: { ingredientName: ingredient.name, note: input.note },
    ipAddress,
  });

  emitNotification(
    {
      id: doc._id.toString(),
      title: "Ingredient unavailable",
      message: `${ingredient.name}: ${input.note}`,
      level: "warning",
      createdAt: doc.createdAt.toISOString(),
    },
    ["admin", "chef"]
  );

  return mapKitchenReport(doc.toObject() as unknown as KitchenReportSource);
}

export async function listIngredientReports(actor: SessionUser, limit = 20): Promise<KitchenIngredientReportDTO[]> {
  await connectDB();
  assertKitchenAccess(actor);

  const docs = await AuditLog.find({ action: INGREDIENT_REPORT_ACTION })
    .sort({ createdAt: -1 })
    .limit(Math.min(limit, 50))
    .lean();

  return docs.map((doc) => mapKitchenReport(doc as unknown as KitchenReportSource));
}
