import { DomainError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions";
import type { SessionUser } from "@/types";

/**
 * Waiters bill their own tables. Anyone who can see every order (admin) may bill any order;
 * everyone else must be the waiter who placed it.
 */
export function assertOrderAccess(
  actor: Pick<SessionUser, "id" | "role" | "permissions">,
  order: { waiter: { toString(): string } },
  action: string
): void {
  if (hasPermission(actor, "orders:read_all")) return;
  if (order.waiter.toString() !== actor.id) {
    throw new DomainError("FORBIDDEN", `You can only ${action} orders you placed.`, 403);
  }
}
