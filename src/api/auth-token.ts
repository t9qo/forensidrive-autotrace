/**
 * Bearer session token store for the `live` data source.
 *
 * - The token is an opaque server session (see `POST /auth/login`).
 * - Held in memory; mirrored to sessionStorage so a reload inside the same tab
 *   keeps the session, but it never lands in localStorage or a cookie we set.
 * - No credentials are ever stored here — only the returned token.
 * - `onExpired` lets the client layer react to a 401 (clear + redirect to login).
 */

const STORAGE_KEY = "forensidrive.session";

interface StoredSession {
  token: string;
  expiresAt: string;
}

let session: StoredSession | null = null;
const listeners = new Set<() => void>();

function readStorage(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed.token) return null;
    if (parsed.expiresAt && Date.parse(parsed.expiresAt) < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStorage(value: StoredSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (value) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable — in-memory only */
  }
}

function notify() {
  for (const fn of listeners) fn();
}

export const authToken = {
  get(): string | null {
    if (!session) session = readStorage();
    return session?.token ?? null;
  },
  set(token: string, expiresAt: string) {
    session = { token, expiresAt };
    writeStorage(session);
    notify();
  },
  clear() {
    session = null;
    writeStorage(null);
    notify();
  },
  isAuthenticated(): boolean {
    return Boolean(authToken.get());
  },
  /** Subscribe to token changes (login / logout / expiry). Returns unsubscribe. */
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
