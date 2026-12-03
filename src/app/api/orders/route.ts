import { handleApiError, successResponse, errorResponse } from "@/lib/api-response";
import { ORDER_STATUSES, type OrderStatus } from "@/constants/orders";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import type { Permission } from "@/types";
import { orderCreateSchema } from "@/lib/validations/order";
import { createOrder, listOrders, type OrderListScope } from "@/services/order.service";

const SCOPE_PERMISSIONS: Record<OrderListScope, Permission> = {
  mine: "orders:read_own",
  kitchen: "orders:kitchen_view",
};

function parseStatuses(raw: string | null): OrderStatus[] | { invalid: string } {
  if (!raw) return [];
  const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
  const invalid = parts.find((p) => !(ORDER_STATUSES as readonly string[]).includes(p));
  if (invalid) return { invalid };
  return parts as OrderStatus[];
}

/** GET /api/orders?scope=mine|kitchen&status=new,confirmed&q=search&limit=50 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = (searchParams.get("scope") ?? "mine") as OrderListScope;
    if (!(scope in SCOPE_PERMISSIONS)) {
      return errorResponse("VALIDATION_ERROR", "Unknown order scope.", 422);
    }

    const guard = await requireApiPermission(SCOPE_PERMISSIONS[scope]);
    if (guard.error) return guard.error;

    const statuses = parseStatuses(searchParams.get("status"));
    if (!Array.isArray(statuses)) {
      return errorResponse("VALIDATION_ERROR", `Unknown order status "${statuses.invalid}".`, 422);
    }

    const search = searchParams.get("q")?.trim().slice(0, 60) || undefined;
    const limit = Number(searchParams.get("limit") ?? 100);

    const orders = await listOrders(guard.user, {
      scope,
      statuses,
      search,
      limit: Number.isFinite(limit) ? limit : 100,
    });

    return successResponse({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}

/** POST /api/orders — waiter places a new order (idempotent per idempotencyKey). */
export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("orders:create");
    if (guard.error) return guard.error;

    const input = orderCreateSchema.parse(await request.json());
    const { order, created } = await createOrder(input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse(
      { order },
      {
        status: created ? 201 : 200,
        message: created
          ? `Order ${order.orderNumber} sent to the kitchen.`
          : `Order ${order.orderNumber} was already submitted.`,
        meta: { duplicate: !created },
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
