import { describe, expect, it } from "vitest";
import { appendCustodyEvent, sha256, validateEvidenceFilename, verifySha256 } from "./evidence-integrity";

describe("evidence integrity", () => {
  it("hashes and verifies bytes with SHA-256", () => {
    const bytes = new TextEncoder().encode("forensic fixture");
    const digest = sha256(bytes);
    expect(digest).toHaveLength(64);
    expect(verifySha256(bytes, digest)).toBe(true);
    expect(verifySha256(new TextEncoder().encode("tampered"), digest)).toBe(false);
  });

  it("builds a linked append-only custody history", () => {
    const first = appendCustodyEvent([], { id: "evt-1", evidenceId: "evd-1", action: "UPLOADED", actorId: "usr-1", occurredAt: "2026-08-27T00:00:00Z", requestId: "req-1" });
    const second = appendCustodyEvent(first, { id: "evt-2", evidenceId: "evd-1", action: "HASHED", actorId: "usr-1", occurredAt: "2026-08-27T00:00:01Z", requestId: "req-1", hashAtCheckpoint: "a".repeat(64) });
    expect(first).toHaveLength(1);
    expect(second).toHaveLength(2);
    expect(second[1]?.previousEventId).toBe("evt-1");
    expect(Object.isFrozen(second)).toBe(true);
  });

  it("rejects path-like or control-character filenames", () => {
    expect(validateEvidenceFilename(" dashcam.mp4 ")).toBe("dashcam.mp4");
    expect(() => validateEvidenceFilename("../secret.txt")).toThrow(/unsafe/);
    expect(() => validateEvidenceFilename("folder\\secret.txt")).toThrow(/unsafe/);
    expect(() => validateEvidenceFilename("bad\u0000name")).toThrow(/unsafe/);
  });
});

