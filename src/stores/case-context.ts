"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Active case context (DFIR-IRIS style).
 *
 * When an investigator "enters" a case, downstream screens (Evidence, Alerts,
 * Timeline, Scenario Lab) scope their default filters to it and the shell shows
 * a persistent case indicator. This is UI scoping only — never an auth boundary.
 */
export interface CaseContextValue {
  caseId: string | null;
  caseRef: string | null;
  caseTitle: string | null;
  setCase: (c: { caseId: string; caseRef: string; caseTitle: string }) => void;
  clearCase: () => void;
}

export const useCaseContext = create<CaseContextValue>()(
  persist(
    (set) => ({
      caseId: null,
      caseRef: null,
      caseTitle: null,
      setCase: ({ caseId, caseRef, caseTitle }) => set({ caseId, caseRef, caseTitle }),
      clearCase: () => set({ caseId: null, caseRef: null, caseTitle: null }),
    }),
    { name: "forensidrive.case-context" },
  ),
);
