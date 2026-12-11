import type { ApiErrorResponse, ApiSuccessResponse } from "@/types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000/api/v1";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Array<{ field?: string; message: string }>;

  constructor(
    message: string,
    status: number,
    code = "REQUEST_ERROR",
    details?: Array<{ field?: string; message: string }>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function buildQueryString(
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  let payload: ApiSuccessResponse<T> | ApiErrorResponse | null = null;
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    payload = await response.json();
  }

  if (!response.ok) {
    const errPayload = payload as ApiErrorResponse | null;
    const message =
      errPayload?.error?.message ||
      `Request failed with status ${response.status}`;
    const code = errPayload?.error?.code || "HTTP_ERROR";
    const details = errPayload?.error?.details;
    throw new ApiError(message, response.status, code, details);
  }

  if (payload && "data" in payload) {
    return (payload as ApiSuccessResponse<T>).data;
  }

  return undefined as T;
}
