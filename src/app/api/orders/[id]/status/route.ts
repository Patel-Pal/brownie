import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { orderStatusActionSchema } from "@/lib/validations/order";
import { transitionOrder } from "@/services/order.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const ACTION_MESSAGES: Record<string, string> = {
  accept: "Order accepted.",
  reject: "Order rejected.",
  preparing: "Preparation started.",
  ready: "Order marked as done.",
  cancel: "Order cancelled.",
};

/**
 * POST /api/orders/:id/status  { action: accept | reject | preparing | ready | cancel, reason? }
 * Permissions are checked per action inside the service (never trusted from the client).
 */
export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const guard = await requireApiAuth();
    if (guard.error) return guard.error;

    const input = orderStatusActionSchema.parse(await request.json());
    const order = await transitionOrder(id, input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ order }, { message: ACTION_MESSAGES[input.action] });
  } catch (error) {
    return handleApiError(error);
  }
}
