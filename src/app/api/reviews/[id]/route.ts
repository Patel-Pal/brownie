import mongoose from "mongoose";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { moderateReviewSchema } from "@/lib/validations/review";
import { moderateReview } from "@/services/review.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("reviews:manage");
    if (guard.error) return guard.error;

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return errorResponse("INVALID_ID", "Invalid review identifier.", 400);
    }

    const body = await request.json();
    const parsed = moderateReviewSchema.parse(body);

    const review = await moderateReview(
      id,
      parsed.status,
      guard.user,
      getClientIp(request)
    );

    if (!review) {
      return errorResponse("NOT_FOUND", "Review not found.", 404);
    }

    return successResponse(
      { review },
      { message: `Review marked as ${parsed.status}.` }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
