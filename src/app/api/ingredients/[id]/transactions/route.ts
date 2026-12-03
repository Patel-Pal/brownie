import mongoose from "mongoose";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { listIngredientTransactions } from "@/services/ingredient.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("inventory:read");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid ingredient identifier.", 400);
    }

    const transactions = await listIngredientTransactions(id);
    return successResponse({ transactions });
  } catch (error) {
    return handleApiError(error);
  }
}
