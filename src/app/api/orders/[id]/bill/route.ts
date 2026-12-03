import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { billSchema } from "@/lib/validations/order";
import { saveBill } from "@/services/billing.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** PUT /api/orders/:id/bill  { discountType, discountValue, discountReason } */
export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const guard = await requireApiAuth();
    if (guard.error) return guard.error;

    const input = billSchema.parse(await request.json());
    const order = await saveBill(id, input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ order }, { message: `Bill generated for ${order.orderNumber}.` });
  } catch (error) {
    return handleApiError(error);
  }
}
