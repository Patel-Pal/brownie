import mongoose from "mongoose";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { categoryUpdateSchema } from "@/lib/validations/menu";
import { deleteCategory, updateCategory } from "@/services/category.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("categories:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid category identifier.", 400);
    }

    const input = categoryUpdateSchema.parse(await request.json());
    const category = await updateCategory(id, input, {
      actor: guard.user,
      ipAddress: getClientIp(request),
    });

    return successResponse({ category }, { message: `Category "${category.name}" updated.` });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const guard = await requireApiPermission("categories:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid category identifier.", 400);
    }

    await deleteCategory(id, { actor: guard.user, ipAddress: getClientIp(request) });
    return successResponse({ deleted: true }, { message: "Category deleted." });
  } catch (error) {
    return handleApiError(error);
  }
}
