import type { ListParams, Paginated } from "@/domain";

/** Deterministic "now" anchor so mock timestamps stay stable across renders. */
export const MOCK_NOW = new Date("2026-08-27T09:00:00.000Z");

export function isoMinus(opts: {
  days?: number;
  hours?: number;
  minutes?: number;
}): string {
  const d = new Date(MOCK_NOW);
  if (opts.days) d.setUTCDate(d.getUTCDate() - opts.days);
  if (opts.hours) d.setUTCHours(d.getUTCHours() - opts.hours);
  if (opts.minutes) d.setUTCMinutes(d.getUTCMinutes() - opts.minutes);
  return d.toISOString();
}

/** Simulated network latency so loading states are exercised in dev. */
export function latency(): Promise<void> {
  const ms = process.env.NODE_ENV === "test" ? 0 : 120 + Math.random() * 240;
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function paginate<T>(rows: T[], params?: ListParams): Paginated<T> {
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.max(1, params?.pageSize ?? 25);
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    page,
    pageSize,
    total: rows.length,
    totalPages: Math.max(1, Math.ceil(rows.length / pageSize)),
  };
}

/** Very small text search across the given fields. */
export function textFilter<T>(rows: T[], q: string | undefined, fields: (keyof T)[]): T[] {
  if (!q) return rows;
  const needle = q.trim().toLowerCase();
  return rows.filter((row) =>
    fields.some((f) => String(row[f] ?? "").toLowerCase().includes(needle)),
  );
}

export function facetFilter<T>(
  rows: T[],
  filters: ListParams["filters"],
  accessors: Partial<Record<string, (row: T) => string>>,
): T[] {
  if (!filters) return rows;
  let out = rows;
  for (const [key, raw] of Object.entries(filters)) {
    if (!raw) continue;
    const accessor = accessors[key];
    if (!accessor) continue;
    const allowed = new Set(Array.isArray(raw) ? raw : [raw]);
    out = out.filter((row) => allowed.has(accessor(row)));
  }
  return out;
}

export function sortRows<T>(rows: T[], params?: ListParams, defaultSort?: keyof T): T[] {
  const key = (params?.sort ?? (defaultSort as string | undefined)) as keyof T | undefined;
  if (!key) return rows;
  const dir = params?.order === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (av === bv) return 0;
    return (av! < bv! ? -1 : 1) * dir;
  });
}

export function notFound(entity: string, id: string): never {
  throw Object.assign(new Error(`${entity} ${id} not found`), {
    status: 404,
    code: "not_found",
  });
}
