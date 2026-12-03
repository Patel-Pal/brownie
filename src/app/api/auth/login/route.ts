import { setAuthCookie } from "@/lib/auth";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { getRoleHomePath } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth";
import { AuthError, authenticateStaff } from "@/services/auth.service";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = await checkRateLimit(`login:${ip}`, 10, 60 * 15);
    if (!rate.allowed) {
      return errorResponse(
        "RATE_LIMITED",
        "Too many sign-in attempts. Please wait a few minutes and try again.",
        429
      );
    }

    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const { user, token } = await authenticateStaff(parsed.email, parsed.password, ip);
    await setAuthCookie(token);

    return successResponse(
      {
        user,
        redirectTo: getRoleHomePath(user.role),
      },
      { message: `Welcome back, ${user.name}!` }
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.code, error.message, error.status);
    }
    return handleApiError(error);
  }
}
