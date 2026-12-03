import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createReviewSchema } from "@/lib/validations/review";
import {
  listAllReviewsForAdmin,
  listApprovedReviews,
  submitCustomerReview,
} from "@/services/review.service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope");

    if (scope === "all") {
      const guard = await requireApiPermission("reviews:manage");
      if (guard.error) return guard.error;
      const reviews = await listAllReviewsForAdmin();
      return successResponse({ reviews });
    }

    const reviews = await listApprovedReviews();
    return successResponse({ reviews });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = await checkRateLimit(`review:${ip}`, 3, 60 * 30);
    if (!rate.allowed) {
      return errorResponse(
        "RATE_LIMITED",
        "You have reached the review submission limit. Please try again later.",
        429
      );
    }

    const body = await request.json();
    const parsed = createReviewSchema.parse(body);

    const review = await submitCustomerReview(parsed, ip);
    return successResponse(
      { review },
      {
        status: 201,
        message:
          "Thank you for your review! It has been submitted and will appear publicly once approved by our team.",
      }
    );
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("DUPLICATE_REVIEW:")) {
      return errorResponse(
        "DUPLICATE_REVIEW",
        error.message.replace("DUPLICATE_REVIEW:", ""),
        409
      );
    }
    return handleApiError(error);
  }
}
