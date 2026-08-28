import { describe, expect, it } from "vitest";
import { allowedInvestigationTransitions, assertInvestigationTransition } from "./investigation-state-machine";

describe("investigation lifecycle", () => {
  it("allows the normal investigative path", () => {
    expect(() => assertInvestigationTransition("NEW", "TRIAGE")).not.toThrow();
    expect(() => assertInvestigationTransition("TRIAGE", "UNDER_INVESTIGATION")).not.toThrow();
    expect(() => assertInvestigationTransition("UNDER_INVESTIGATION", "WAITING_REVIEW")).not.toThrow();
    expect(() => assertInvestigationTransition("WAITING_REVIEW", "CLOSED", { disposition: "FRAUD_CONFIRMED" })).not.toThrow();
  });

  it("rejects skipped, reopened, and disposition-free closure", () => {
    expect(() => assertInvestigationTransition("NEW", "UNDER_INVESTIGATION")).toThrow(/cannot transition/);
    expect(() => assertInvestigationTransition("CLOSED", "TRIAGE")).toThrow(/cannot transition/);
    expect(() => assertInvestigationTransition("TRIAGE", "CLOSED")).toThrow(/requires a disposition/);
    expect(allowedInvestigationTransitions("CLOSED")).toEqual([]);
  });
});

