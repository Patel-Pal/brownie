import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { kitchenIngredientReportSchema } from "@/lib/validations/order";
import { listIngredientReports, reportIngredientUnavailable } from "@/services/kitchen.service";

/** GET /api/kitchen/ingredient-reports — recent shortage reports (kitchen staff). */
export async function GET() {
  try {
    const guard = await requireApiPermission("orders:kitchen_view");
    if (guard.error) return guard.error;

    const reports = await listIngredientReports(guard.user);
    return successResponse({ reports });
  } catch (error) {
    return handleApiError(error);
  }
}

/** POST /api/kitchen/ingredient-reports — chef reports an unavailable ingredient. */
export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("orders:kitchen_view");
    if (guard.error) return guard.error;

    const input = kitchenIngredientReportSchema.parse(await request.json());
    const report = await reportIngredientUnavailable(input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ report }, { status: 201, message: `${report.ingredientName} reported as unavailable.` });
  } catch (error) {
    return handleApiError(error);
  }
}
