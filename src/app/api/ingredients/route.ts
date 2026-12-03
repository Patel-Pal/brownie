import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { ingredientCreateSchema } from "@/lib/validations/inventory";
import { createIngredient, listIngredients } from "@/services/ingredient.service";

export async function GET() {
  try {
    const guard = await requireApiPermission("ingredients:read");
    if (guard.error) return guard.error;

    const ingredients = await listIngredients();
    return successResponse({ ingredients });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("ingredients:manage");
    if (guard.error) return guard.error;

    const input = ingredientCreateSchema.parse(await request.json());
    const ingredient = await createIngredient(input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse(
      { ingredient },
      { status: 201, message: `Ingredient "${ingredient.name}" added.` }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
