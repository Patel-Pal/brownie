import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { SALES_PERIODS, type SalesPeriod } from "@/lib/sales-range";
import { getSalesSummary } from "@/services/analytics.service";

/** GET /api/analytics/summary?period=today|yesterday|7d|30d|all  (admin only) */
export async function GET(request: Request) {
  try {
    const guard = await requireApiPermission("analytics:read");
    if (guard.error) return guard.error;

    const period = new URL(request.url).searchParams.get("period") ?? "today";
    if (!(SALES_PERIODS as readonly string[]).includes(period)) {
      return errorResponse("VALIDATION_ERROR", "Unknown period.", 422);
    }

    const summary = await getSalesSummary(period as SalesPeriod);
    return successResponse({ summary });
  } catch (error) {
    return handleApiError(error);
  }
}
