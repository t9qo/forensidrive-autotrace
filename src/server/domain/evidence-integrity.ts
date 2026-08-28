import { createHash } from "node:crypto";

export const CUSTODY_ACTIONS = ["COLLECTED", "UPLOADED", "HASHED", "ACCESSED", "DOWNLOADED", "TRANSFERRED", "VERIFIED", "VERIFICATION_FAILED", "EXPORTED"] as const;
export type CustodyAction = (typeof CUSTODY_ACTIONS)[number];

export interface CustodyEvent {
  readonly id: string;
  readonly evidenceId: string;
  readonly action: CustodyAction;
  readonly actorId: string;
  readonly occurredAt: string;
  readonly requestId: string;
  readonly hashAtCheckpoint?: string;
  readonly purpose?: string;
  readonly previousEventId?: string;
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function verifySha256(bytes: Uint8Array, expectedHash: string): boolean {
  if (!/^[a-f0-9]{64}$/.test(expectedHash)) throw new TypeError("Expected hash must be lowercase SHA-256 hex");
  return sha256(bytes) === expectedHash;
}

export function validateEvidenceFilename(filename: string): string {
  const normalized = filename.normalize("NFC").trim();
  if (!normalized || normalized.length > 255) throw new TypeError("Filename length is invalid");
  if (/[/\\\u0000-\u001f\u007f]/u.test(normalized) || normalized === "." || normalized === "..") {
    throw new TypeError("Filename contains unsafe characters");
  }
  return normalized;
}

export function appendCustodyEvent(
  current: readonly CustodyEvent[],
  next: Omit<CustodyEvent, "previousEventId">,
): readonly CustodyEvent[] {
  if (current.some((event) => event.id === next.id)) throw new Error("Duplicate custody event id");
  const previousEventId = current.at(-1)?.id;
  const appended: CustodyEvent = Object.freeze({ ...next, ...(previousEventId ? { previousEventId } : {}) });
  return Object.freeze([...current, appended]);
}

