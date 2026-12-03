import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { categoryInputSchema } from "@/lib/validations/menu";
import { getPublicCategories } from "@/services/landing.service";
import { createCategory, listCategoriesAdmin } from "@/services/category.service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    if (searchParams.get("scope") === "all") {
      const guard = await requireApiPermission("categories:manage");
      if (guard.error) return guard.error;
      const categories = await listCategoriesAdmin();
      return successResponse({ categories });
    }

    const categories = await getPublicCategories();
    return successResponse({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("categories:manage");
    if (guard.error) return guard.error;

    const input = categoryInputSchema.parse(await request.json());
    const category = await createCategory(input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ category }, { status: 201, message: `Category "${category.name}" created.` });
  } catch (error) {
    return handleApiError(error);
  }
}
