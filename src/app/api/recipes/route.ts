import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { recipeInputSchema } from "@/lib/validations/recipe";
import { createRecipe, listRecipes } from "@/services/recipe.service";

export async function GET(request: Request) {
  try {
    const guard = await requireApiPermission("recipes:read");
    if (guard.error) return guard.error;

    const { searchParams } = new URL(request.url);
    const recipes = await listRecipes(searchParams.get("productId") ?? undefined);
    return successResponse({ recipes });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("recipes:manage");
    if (guard.error) return guard.error;

    const input = recipeInputSchema.parse(await request.json());
    const recipe = await createRecipe(input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ recipe }, { status: 201, message: `Recipe "${recipe.name}" saved.` });
  } catch (error) {
    return handleApiError(error);
  }
}
