import { clearAuthCookie, getSessionFromCookies } from "@/lib/auth";
import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { isMongoConfigured } from "@/lib/mongodb";
import { getFreshSessionUser } from "@/services/auth.service";

export async function GET() {
  try {
    const cookieSession = await getSessionFromCookies();
    if (!cookieSession) {
      return errorResponse("UNAUTHORIZED", "Not authenticated.", 401);
    }

    if (isMongoConfigured()) {
      const fresh = await getFreshSessionUser(cookieSession.id);
      if (!fresh) {
        await clearAuthCookie();
        return errorResponse(
          "SESSION_EXPIRED",
          "Account is inactive or no longer valid.",
          401
        );
      }
      return successResponse({ user: fresh });
    }

    return successResponse({ user: cookieSession });
  } catch (error) {
    return handleApiError(error);
  }
}
