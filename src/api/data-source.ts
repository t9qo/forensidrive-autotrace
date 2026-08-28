/**
 * Selects where the frontend reads data from.
 *
 *   NEXT_PUBLIC_DATA_SOURCE=mock  → every service call is served by src/mocks
 *   NEXT_PUBLIC_DATA_SOURCE=live  → calls AutoTrace at NEXT_PUBLIC_AUTOTRACE_API_BASE_URL
 *
 * Components and hooks never branch on this — only src/api/services does.
 */
export type DataSource = "mock" | "live";

export const DATA_SOURCE: DataSource =
  process.env.NEXT_PUBLIC_DATA_SOURCE === "live" ? "live" : "mock";

/** AutoTrace backend origin. Service methods include their `/api/*` paths. */
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_AUTOTRACE_API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://192.168.164.137:8000"
).replace(/\/$/, "");

export const API_REQUEST_TIMEOUT_MS = Number(
  process.env.NEXT_PUBLIC_API_REQUEST_TIMEOUT_MS ?? 6_000,
);

/** AutoTrace's published endpoint list has no auth route, so auth is opt-in. */
export const REQUIRE_AUTH = process.env.NEXT_PUBLIC_REQUIRE_AUTH === "true";

export function isMock(): boolean {
  return DATA_SOURCE === "mock";
}
