import { describe, expect, it } from "vitest";
import { CreateEvidenceUploadIntentCommand, OpenInvestigationCommand, PaginationQuery } from "./command-schemas";

describe("strict HTTP command validation", () => {
  it("rejects mass-assignment fields", () => {
    expect(OpenInvestigationCommand.safeParse({ title: "Case title", priority: "HIGH", ownerId: "c48b965f-ad9f-4ce0-adc0-b23e364537ce", status: "CLOSED" }).success).toBe(false);
  });

  it("caps pagination and evidence sizes", () => {
    expect(PaginationQuery.safeParse({ page: "1", pageSize: "101" }).success).toBe(false);
    expect(CreateEvidenceUploadIntentCommand.safeParse({ originalFilename: "a.bin", mimeType: "application/octet-stream", sizeBytes: 6 * 1024 * 1024 * 1024, source: "DEVICE_EXTRACTION", acquisitionTimestamp: "2026-08-27T00:00:00Z" }).success).toBe(false);
  });
});

