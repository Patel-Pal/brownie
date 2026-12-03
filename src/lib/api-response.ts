import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DomainError } from "@/lib/errors";
import type { ApiError, ApiSuccess } from "@/types";

export function successResponse<T>(
  data: T,
  options?: { status?: number; message?: string; meta?: Record<string, unknown> }
): NextResponse<ApiSuccess<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(options?.message ? { message: options.message } : {}),
      ...(options?.meta ? { meta: options.meta } : {}),
    },
    { status: options?.status ?? 200 }
  );
}

export function errorResponse(
  code: string,
  message: string,
  status = 400,
  details?: Record<string, string[]>
): NextResponse<ApiError> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

export function handleApiError(error: unknown): NextResponse<ApiError> {
  if (error instanceof DomainError) {
    return errorResponse(error.code, error.message, error.status);
  }

  if (error instanceof ZodError) {
    const details: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const path = issue.path.join(".") || "root";
      if (!details[path]) details[path] = [];
      details[path].push(issue.message);
    }
    return errorResponse("VALIDATION_ERROR", "Please check your input fields.", 422, details);
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    return errorResponse(
      "DUPLICATE_ENTRY",
      "A record with this unique value already exists.",
      409
    );
  }

  const message =
    error instanceof Error ? error.message : "An unexpected server error occurred.";
  return errorResponse("INTERNAL_ERROR", message, 500);
}
