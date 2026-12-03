import mongoose from "mongoose";
import { DomainError } from "@/lib/errors";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { recipeUpdateSchema } from "@/lib/validations/recipe";
import { deleteRecipe, getRecipe, updateRecipe } from "@/services/recipe.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("recipes:read");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid recipe identifier.", 400);
    }

    const recipe = await getRecipe(id);
    if (!recipe) throw new DomainError("NOT_FOUND", "Recipe not found.", 404);
    return successResponse({ recipe });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("recipes:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid recipe identifier.", 400);
    }

    const input = recipeUpdateSchema.parse(await request.json());
    const recipe = await updateRecipe(id, input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ recipe }, { message: `Recipe "${recipe.name}" updated (v${recipe.version}).` });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("recipes:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid recipe identifier.", 400);
    }

    await deleteRecipe(id, { actor: guard.user, ipAddress: getClientIp(request) });
    return successResponse({ deleted: true }, { message: "Recipe deleted." });
  } catch (error) {
    return handleApiError(error);
  }
}
