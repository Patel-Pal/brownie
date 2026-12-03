import mongoose from "mongoose";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { ingredientUpdateSchema } from "@/lib/validations/inventory";
import { deleteIngredient, updateIngredient } from "@/services/ingredient.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("ingredients:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid ingredient identifier.", 400);
    }

    const input = ingredientUpdateSchema.parse(await request.json());
    const ingredient = await updateIngredient(id, input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ ingredient }, { message: `Ingredient "${ingredient.name}" updated.` });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("ingredients:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid ingredient identifier.", 400);
    }

    await deleteIngredient(id, { actor: guard.user, ipAddress: getClientIp(request) });
    return successResponse({ deleted: true }, { message: "Ingredient removed." });
  } catch (error) {
    return handleApiError(error);
  }
}
