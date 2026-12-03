import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { requestPasswordReset } from "@/services/auth.service";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = await checkRateLimit(`forgot:${ip}`, 5, 60 * 15);
    if (!rate.allowed) {
      return errorResponse(
        "RATE_LIMITED",
        "Too many password reset requests. Please try again later.",
        429
      );
    }

    const body = await request.json();
    const parsed = forgotPasswordSchema.parse(body);

    await requestPasswordReset(parsed.email, ip);

    return successResponse(
      { sent: true },
      {
        message:
          "If an active staff account exists for that email, a password reset link has been sent.",
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
