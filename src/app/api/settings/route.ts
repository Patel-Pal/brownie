import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { updateBusinessSettingsSchema } from "@/lib/validations/settings";
import { getPublicSettings } from "@/services/landing.service";
import { updateBusinessSettings } from "@/services/settings.service";

export async function GET() {
  try {
    const settings = await getPublicSettings();
    return successResponse({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const guard = await requireApiPermission("settings:manage");
    if (guard.error) return guard.error;

    const body = await request.json();
    const parsed = updateBusinessSettingsSchema.parse(body);

    const settings = await updateBusinessSettings(
      parsed,
      guard.user,
      getClientIp(request)
    );

    return successResponse(
      { settings },
      { message: "Store settings saved and published." }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
