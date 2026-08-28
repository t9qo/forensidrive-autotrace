import type { ZodTypeAny } from "zod";
import type { ApiError, ListParams } from "@/domain";
import { API_BASE_URL, API_REQUEST_TIMEOUT_MS } from "./data-source";
import { authToken } from "./auth-token";

/**
 * HTTP transport for the live AutoTrace backend.
 *
 * - Uses `NEXT_PUBLIC_AUTOTRACE_API_BASE_URL` via `src/api/data-source.ts`.
 * - Attaches `Authorization: Bearer <token>` when the in-memory token store has one.
 * - Generates an `Idempotency-Key` for every mutating request (the router
 *   rejects mutations without one) and forwards `If-Match` when supplied.
 * - Normalises RFC-9457 `problem+json` into `ForensiApiError`.
 * - On 401 clears the session and emits `forensidrive:auth-expired`.
 * - Optionally validates responses against a zod schema (dev), so backend drift
 *   from src/domain fails loudly instead of corrupting the UI.
 */

export class ForensiApiError extends Error implements ApiError {
  status: number;
  code: string;
  details?: unknown;
  requestId?: string;

  constructor(error: ApiError & { requestId?: string }) {
    super(error.message);
    this.name = "ForensiApiError";
    this.status = error.status;
    this.code = error.code;
    this.details = error.details;
    this.requestId = error.requestId;
  }

  get isAuth(): boolean {
    return this.status === 401 || this.status === 403;
  }
}

function toQueryString(params?: ListParams): string {
  if (!params) return "";
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.pageSize) sp.set("pageSize", String(params.pageSize));
  if (params.sort) sp.set("sort", params.sort);
  if (params.order) sp.set("order", params.order);
  if (params.q) sp.set("q", params.q);
  for (const [key, value] of Object.entries(params.filters ?? {})) {
    if (value == null) continue;
    for (const v of Array.isArray(value) ? value : [value]) sp.append(key, v);
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

function idempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
}

function withTimeout(signal?: AbortSignal): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT_MS);
  const abort = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", abort, { once: true });

  return {
    signal: controller.signal,
    cleanup: () => {
      globalThis.clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    },
  };
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  params?: ListParams;
  body?: unknown;
  /** Sent raw (multipart evidence upload). Skips JSON encoding. */
  formData?: FormData;
  signal?: AbortSignal;
  /** Optimistic-concurrency guard for investigation transitions. */
  ifMatch?: number | string;
  /**
   * Optional dev-time contract check. The parsed value is NOT returned typed —
   * services own the wire→domain mapping (src/api/mappers). This only logs drift.
   */
  schema?: ZodTypeAny;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", params, body, formData, signal, ifMatch, schema } = options;
  const url = `${API_BASE_URL}${path}${toQueryString(params)}`;
  const mutating = method !== "GET";

  const headers: Record<string, string> = { Accept: "application/json" };
  const token = authToken.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (mutating) headers["Idempotency-Key"] = idempotencyKey();
  if (ifMatch != null) headers["If-Match"] = `"${String(ifMatch).replace(/"/g, "")}"`;
  if (body !== undefined && !formData) headers["Content-Type"] = "application/json";

  let res: Response;
  const requestSignal = withTimeout(signal);
  try {
    res = await fetch(url, {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal: requestSignal.signal,
      credentials: "include",
    });
  } catch (cause) {
    throw new ForensiApiError({
      status: 0,
      code: "network_error",
      message: "تعذّر الاتصال بالخادم",
      details: cause,
    });
  } finally {
    requestSignal.cleanup();
  }

  const payload = res.status === 204 ? null : await res.json().catch(() => null);

  if (res.status === 401) {
    authToken.clear();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("forensidrive:auth-expired"));
    }
  }

  if (!res.ok) {
    const p = payload as { code?: string; title?: string; detail?: string; requestId?: string } | null;
    throw new ForensiApiError({
      status: res.status,
      code: p?.code ?? "http_error",
      message: p?.detail ?? p?.title ?? res.statusText,
      details: payload,
      requestId: p?.requestId,
    });
  }

  if (schema && process.env.NODE_ENV !== "production") {
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      console.error(`[contract] ${path} failed validation`, parsed.error.format());
    }
  }

  return payload as T;
}

export const http = {
  get: <T = unknown>(path: string, options?: Omit<RequestOptions, "method" | "body" | "formData">) =>
    request<T>(path, { ...options, method: "GET" }),
  post: <T = unknown>(path: string, body?: unknown, options?: Omit<RequestOptions, "method">) =>
    request<T>(path, { ...options, method: "POST", body }),
  postForm: <T = unknown>(path: string, formData: FormData, options?: Omit<RequestOptions, "method" | "body">) =>
    request<T>(path, { ...options, method: "POST", formData }),
  patch: <T = unknown>(path: string, body?: unknown, options?: Omit<RequestOptions, "method">) =>
    request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T = unknown>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    request<T>(path, { ...options, method: "DELETE" }),
};
