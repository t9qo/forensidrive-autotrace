export const INVESTIGATION_STATUSES = [
  "NEW",
  "TRIAGE",
  "UNDER_INVESTIGATION",
  "WAITING_REVIEW",
  "ESCALATED",
  "CLOSED",
] as const;

export type InvestigationStatus = (typeof INVESTIGATION_STATUSES)[number];

const allowedTransitions: Readonly<Record<InvestigationStatus, readonly InvestigationStatus[]>> = {
  NEW: ["TRIAGE", "CLOSED"],
  TRIAGE: ["UNDER_INVESTIGATION", "ESCALATED", "CLOSED"],
  UNDER_INVESTIGATION: ["WAITING_REVIEW", "ESCALATED"],
  WAITING_REVIEW: ["UNDER_INVESTIGATION", "ESCALATED", "CLOSED"],
  ESCALATED: ["UNDER_INVESTIGATION", "WAITING_REVIEW", "CLOSED"],
  CLOSED: [],
};

export class InvalidInvestigationTransition extends Error {
  readonly code = "INVALID_INVESTIGATION_TRANSITION";

  constructor(from: InvestigationStatus, to: InvestigationStatus) {
    super(`Investigation cannot transition from ${from} to ${to}`);
    this.name = "InvalidInvestigationTransition";
  }
}

export interface TransitionContext {
  disposition?: "FRAUD_CONFIRMED" | "FRAUD_SUSPECTED" | "NO_FRAUD" | "INCONCLUSIVE";
}

export function assertInvestigationTransition(
  from: InvestigationStatus,
  to: InvestigationStatus,
  context: TransitionContext = {},
): void {
  if (!allowedTransitions[from].includes(to)) {
    throw new InvalidInvestigationTransition(from, to);
  }
  if (to === "CLOSED" && !context.disposition) {
    throw new Error("Closing an investigation requires a disposition");
  }
}

export function allowedInvestigationTransitions(from: InvestigationStatus): readonly InvestigationStatus[] {
  return allowedTransitions[from];
}

