import mongoose from "mongoose";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { updateUserSchema } from "@/lib/validations/user";
import { updateEmployee } from "@/services/user.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("employees:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid employee identifier.", 400);
    }

    const body = await request.json();
    const parsed = updateUserSchema.parse(body);

    if (id === guard.user.id && parsed.isActive === false) {
      return errorResponse(
        "CANNOT_DISABLE_SELF",
        "You cannot deactivate your own administrator account.",
        400
      );
    }

    const updated = await updateEmployee(id, parsed, guard.user, getClientIp(request));
    if (!updated) {
      return errorResponse("NOT_FOUND", "Employee not found.", 404);
    }

    return successResponse(
      { employee: updated },
      { message: `Updated ${updated.name}.` }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
