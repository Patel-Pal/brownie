import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/permissions";
import { getOrderForActor } from "@/services/order.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** GET /api/orders/:id — owner waiter, kitchen, or billing staff only. */
export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const guard = await requireApiAuth();
    if (guard.error) return guard.error;

    const order = await getOrderForActor(id, guard.user);
    return successResponse({ order });
  } catch (error) {
    return handleApiError(error);
  }
}
