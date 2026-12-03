import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { productInputSchema } from "@/lib/validations/menu";
import { createProduct, listProductsAdmin } from "@/services/product.service";
import { getPublicProducts } from "@/services/landing.service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    if (searchParams.get("scope") === "admin") {
      const guard = await requireApiPermission("products:manage");
      if (guard.error) return guard.error;
      const products = await listProductsAdmin();
      return successResponse({ products });
    }

    const products = await getPublicProducts({
      categorySlug: searchParams.get("category") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      bestSellersOnly: searchParams.get("bestSellers") === "true",
    });

    return successResponse({ products });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("products:manage");
    if (guard.error) return guard.error;

    const input = productInputSchema.parse(await request.json());
    const product = await createProduct(input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ product }, { status: 201, message: `Product "${product.name}" created.` });
  } catch (error) {
    return handleApiError(error);
  }
}
