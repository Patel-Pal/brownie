import mongoose from "mongoose";
import { tryConnectDB } from "@/lib/mongodb";
import { AuditLog } from "@/models";
import type { RoleSlug } from "@/types";

interface LogAuditInput {
  actorId?: string;
  actorName: string;
  actorRole: RoleSlug | "system";
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

export async function recordAuditLog(input: LogAuditInput): Promise<void> {
  const conn = await tryConnectDB();
  if (!conn) return;

  try {
    await AuditLog.create({
      actorId:
        input.actorId && mongoose.isValidObjectId(input.actorId)
          ? new mongoose.Types.ObjectId(input.actorId)
          : undefined,
      actorName: input.actorName,
      actorRole: input.actorRole,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata,
      ipAddress: input.ipAddress,
    });
  } catch (err) {
    console.error("[AuditLog] Failed to record audit entry:", err);
  }
}
