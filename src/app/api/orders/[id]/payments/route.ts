import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { paymentSchema } from "@/lib/validations/order";
import { recordPayment } from "@/services/billing.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** POST /api/orders/:id/payments — records one payment and completes the order. */
export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const guard = await requireApiAuth();
    if (guard.error) return guard.error;

    const input = paymentSchema.parse(await request.json());
    const { order, created } = await recordPayment(id, input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse(
      { order },
      {
        status: created ? 201 : 200,
        message: created
          ? `Payment recorded. Receipt ${order.receiptNumber} issued.`
          : `Payment already recorded for ${order.orderNumber}.`,
        meta: { duplicate: !created },
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
