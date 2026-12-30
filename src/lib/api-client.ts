import type { ApiErrorResponse, ApiSuccessResponse } from "./types";

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim();
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

export const STORAGE_KEYS = {
  ACCESS_TOKEN: "assetvault_access_token",
  REFRESH_TOKEN: "assetvault_refresh_token",
  USER: "assetvault_user",
  DEVICE_TOKENS: "assetvault_device_tokens",
} as const;

export type ConnectionIssueType = "offline" | "server_error";

export interface ConnectionIssueDetail {
  type: ConnectionIssueType | null;
  statusCode?: number;
  message?: string;
}

export const CONNECTION_ISSUE_EVENT = "app:connection-issue";

export function emitConnectionIssue(detail: ConnectionIssueDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ConnectionIssueDetail>(CONNECTION_ISSUE_EVENT, { detail })
  );
}

export class ApiError extends Error {
  statusCode: number;
  data: unknown;

  constructor(statusCode: number, message: string, data: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.data = data;
  }
}

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  } catch {
    return null;
  }
}

export function setTokens(accessToken: string, refreshToken: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
  } catch {
    // ignore storage errors
  }
}

export function clearStoredSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
  } catch {
    // ignore storage errors
  }
}

export function getAssetUrl(path?: string | null): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path) || path.startsWith("data:") || path.startsWith("blob:")) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

async function performTokenRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/v1/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) return null;

    const json = (await response.json().catch(() => null)) as ApiSuccessResponse<{
      accessToken: string;
      refreshToken: string;
    }> | null;

    if (!json?.data?.accessToken) return null;

    setTokens(json.data.accessToken, json.data.refreshToken || refreshToken);
    return json.data.accessToken;
  } catch {
    return null;
  }
}

async function getRefreshedAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = performTokenRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
  isRetry?: boolean;
}

export function buildQueryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.set(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiSuccessResponse<T>> {
  const { body, skipAuth = false, isRetry = false, headers, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const requestHeaders = new Headers(headers);
  if (!isFormData && body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (!skipAuth) {
    const token = getAccessToken();
    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
          ? (body as FormData)
          : JSON.stringify(body),
    });
  } catch {
    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
    const message = isOffline
      ? "No internet connection detected. Please check your network and try again."
      : `Unable to reach the server (${API_BASE_URL || window.location.origin}). Make sure the backend is running.`;
    emitConnectionIssue({
      type: isOffline ? "offline" : "server_error",
      statusCode: 0,
      message,
    });
    throw new ApiError(0, message);
  }

  // Handle expired access token via silent refresh once
  if (response.status === 401 && !skipAuth && !isRetry && !path.includes("/auth/v1/")) {
    const nextToken = await getRefreshedAccessToken();
    if (nextToken) {
      return apiRequest<T>(path, { ...options, isRetry: true });
    }
    clearStoredSession();
    onUnauthorized?.();
    throw new ApiError(401, "Your session has expired. Please sign in again.");
  }

  const json = await response.json().catch(() => null);

  if (!response.ok || (json && json.success === false)) {
    const errPayload = json as ApiErrorResponse | null;
    const code = errPayload?.responseCode || response.status;
    const message =
      errPayload?.errMessage ||
      (json as { message?: string } | null)?.message ||
      `Request failed with status ${response.status}`;

    if (response.status >= 500) {
      emitConnectionIssue({
        type: "server_error",
        statusCode: response.status,
        message:
          errPayload?.errMessage ||
          "The backend server encountered an unexpected error. Please try again shortly.",
      });
    }

    throw new ApiError(code, message, errPayload?.data);
  }

  emitConnectionIssue({ type: null });
  return json as ApiSuccessResponse<T>;
}

export async function rawGet<T>(path: string): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
    const message = isOffline
      ? "No internet connection detected. Please check your network and try again."
      : `Unable to reach the server (${API_BASE_URL || window.location.origin}). Make sure the backend is running.`;
    emitConnectionIssue({
      type: isOffline ? "offline" : "server_error",
      statusCode: 0,
      message,
    });
    throw new ApiError(0, message);
  }
  if (!response.ok) {
    if (response.status >= 500) {
      emitConnectionIssue({
        type: "server_error",
        statusCode: response.status,
        message: "The backend server encountered an unexpected error. Please try again shortly.",
      });
    }
    throw new ApiError(response.status, `Health check failed (${response.status})`);
  }
  emitConnectionIssue({ type: null });
  return (await response.json()) as T;
}
