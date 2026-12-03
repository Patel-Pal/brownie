import type { ApiSuccess } from "@/types";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, string[]>;

  constructor(message: string, code: string, status: number, details?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
}

/** Typed fetch wrapper for the Brownie Buddies JSON API envelope. */
export async function apiRequest<T>(
  url: string,
  options: RequestOptions = {}
): Promise<ApiSuccess<T>> {
  const { method = "GET", body } = options;
  const hasBody = body !== undefined;

  const res = await fetch(url, {
    method,
    credentials: "include",
    headers: hasBody ? { "Content-Type": "application/json" } : undefined,
    body: hasBody ? JSON.stringify(body) : undefined,
  });

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  const envelope = json as
    | { success?: boolean; error?: { code?: string; message?: string; details?: Record<string, string[]> } }
    | null;

  if (!res.ok || !envelope || envelope.success !== true) {
    throw new ApiError(
      envelope?.error?.message || "Something went wrong. Please try again.",
      envelope?.error?.code || "REQUEST_FAILED",
      res.status,
      envelope?.error?.details
    );
  }

  return envelope as unknown as ApiSuccess<T>;
}
