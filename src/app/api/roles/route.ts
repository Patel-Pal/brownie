import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { listRolesWithCounts } from "@/services/user.service";

export async function GET() {
  try {
    const guard = await requireApiPermission("roles:read");
    if (guard.error) return guard.error;

    const roles = await listRolesWithCounts();
    return successResponse({ roles });
  } catch (error) {
    return handleApiError(error);
  }
}
