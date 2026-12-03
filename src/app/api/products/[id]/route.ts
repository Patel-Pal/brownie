import mongoose from "mongoose";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { productUpdateSchema } from "@/lib/validations/menu";
import { deleteProduct, updateProduct } from "@/services/product.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("products:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid product identifier.", 400);
    }

    const input = productUpdateSchema.parse(await request.json());
    const product = await updateProduct(id, input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ product }, { message: `Product "${product.name}" updated.` });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("products:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid product identifier.", 400);
    }

    await deleteProduct(id, { actor: guard.user, ipAddress: getClientIp(request) });
    return successResponse({ deleted: true }, { message: "Product removed from the menu." });
  } catch (error) {
    return handleApiError(error);
  }
}
