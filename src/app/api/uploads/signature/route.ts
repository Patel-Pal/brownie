import { errorResponse, handleApiError, successResponse } from "@/lib/api-response";
import { createUploadSignature, isCloudinaryConfigured } from "@/lib/cloudinary";
import { requireApiPermission } from "@/lib/permissions";

/** Issues a short-lived signed payload for direct browser uploads to Cloudinary. */
export async function POST() {
  try {
    const guard = await requireApiPermission("products:manage");
    if (guard.error) return guard.error;

    if (!isCloudinaryConfigured()) {
      return errorResponse(
        "UPLOADS_UNCONFIGURED",
        "Image uploads are not configured yet. Paste an image URL instead.",
        503
      );
    }

    return successResponse(createUploadSignature());
  } catch (error) {
    return handleApiError(error);
  }
}
