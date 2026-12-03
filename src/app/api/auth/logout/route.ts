import { clearAuthCookie, getSessionFromCookies } from "@/lib/auth";
import { successResponse } from "@/lib/api-response";
import { getClientIp } from "@/lib/rate-limit";
import { recordAuditLog } from "@/services/audit.service";

export async function POST(request: Request) {
  const session = await getSessionFromCookies();
  await clearAuthCookie();

  if (session) {
    await recordAuditLog({
      actorId: session.id,
      actorName: session.name,
      actorRole: session.role,
      action: "auth.logout",
      entityType: "User",
      entityId: session.id,
      ipAddress: getClientIp(request),
    });
  }

  return successResponse({ loggedOut: true }, { message: "Signed out successfully." });
}
