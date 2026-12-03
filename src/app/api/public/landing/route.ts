import { handleApiError, successResponse } from "@/lib/api-response";
import { getLandingData } from "@/services/landing.service";

export async function GET() {
  try {
    const data = await getLandingData();
    return successResponse(data);
  } catch (error) {
    return handleApiError(error);
  }
}
