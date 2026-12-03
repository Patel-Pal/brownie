import { handleApiError, successResponse } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/permissions";
import { getClientIp } from "@/lib/rate-limit";
import { createUserSchema } from "@/lib/validations/user";
import { createEmployee, listEmployees } from "@/services/user.service";

export async function GET() {
  try {
    const guard = await requireApiPermission("employees:read");
    if (guard.error) return guard.error;

    const employees = await listEmployees();
    return successResponse({ employees });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("employees:manage");
    if (guard.error) return guard.error;

    const body = await request.json();
    const parsed = createUserSchema.parse(body);

    const employee = await createEmployee(parsed, guard.user, getClientIp(request));
    return successResponse(
      { employee },
      { status: 201, message: `Staff member ${employee.name} created.` }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
