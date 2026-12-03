import mongoose from "mongoose";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { stockAdjustmentSchema } from "@/lib/validations/inventory";
import { adjustIngredientStock } from "@/services/ingredient.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("inventory:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid ingredient identifier.", 400);
    }

    const input = stockAdjustmentSchema.parse(await request.json());
    const ingredient = await adjustIngredientStock(id, input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ ingredient }, { message: "Stock updated and logged." });
  } catch (error) {
    return handleApiError(error);
  }
}
