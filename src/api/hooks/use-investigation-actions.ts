"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../query-keys";
import { claimsService, investigationsService } from "../services";

/**
 * Investigation Workspace primary actions. Each maps to a backend command
 * endpoint; the mock branch mutates the in-memory fixtures. All invalidate the
 * relevant query subtrees so the workspace reflects the change immediately.
 */

export function useTransitionInvestigation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      version: number;
      toStatus: string;
      reason: string;
      disposition?: string;
    }) => investigationsService.transition(id, input.version, input),
    onSuccess: (inv) => {
      qc.setQueryData(qk.investigations.detail(id), inv);
      qc.invalidateQueries({ queryKey: qk.investigations.all });
      qc.invalidateQueries({ queryKey: qk.investigations.timeline(id) });
      qc.invalidateQueries({ queryKey: qk.investigations.audit(id) });
    },
  });
}

export function useAddFinding(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      title: string;
      description: string;
      severity: string;
      confidence: string;
    }) => investigationsService.addFinding(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.investigations.findings(id) });
      qc.invalidateQueries({ queryKey: qk.investigations.detail(id) });
      qc.invalidateQueries({ queryKey: qk.investigations.timeline(id) });
    },
  });
}

export function useAddNote(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { body: string; pinned?: boolean }) =>
      investigationsService.addNote(id, input.body, input.pinned ?? false),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.investigations.notes(id) }),
  });
}

export function useAssignAnalyst(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => investigationsService.addMember(id, userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.investigations.detail(id) });
      qc.invalidateQueries({ queryKey: qk.investigations.audit(id) });
    },
  });
}

export function useLinkAlert(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (alertId: string) => investigationsService.linkAlert(id, alertId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.investigations.alerts(id) });
      qc.invalidateQueries({ queryKey: qk.investigations.detail(id) });
      qc.invalidateQueries({ queryKey: qk.investigations.timeline(id) });
      qc.invalidateQueries({ queryKey: qk.alerts.all });
    },
  });
}

export function useUploadEvidence(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      file: File;
      source: string;
      acquisitionTimestamp: string;
      classification?: string;
    }) =>
      investigationsService.uploadEvidence(id, input.file, {
        source: input.source,
        acquisitionTimestamp: input.acquisitionTimestamp,
        classification: input.classification,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.investigations.evidence(id) });
      qc.invalidateQueries({ queryKey: qk.investigations.detail(id) });
      qc.invalidateQueries({ queryKey: qk.investigations.timeline(id) });
      qc.invalidateQueries({ queryKey: qk.evidence.all });
    },
  });
}

/* --- Claim actions --------------------------------------------- */

export function useGenerateClaimRisk(claimId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => claimsService.generateRisk(claimId),
    onSuccess: (risk) => {
      qc.setQueryData(qk.claims.risk(claimId), risk);
      qc.invalidateQueries({ queryKey: qk.claims.detail(claimId) });
      qc.invalidateQueries({ queryKey: qk.claims.timeline(claimId) });
    },
  });
}

export function useAssignClaimInvestigator(claimId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (investigatorId: string) =>
      claimsService.assignInvestigator(claimId, investigatorId),
    onSuccess: (claim) => {
      qc.setQueryData(qk.claims.detail(claimId), claim);
      qc.invalidateQueries({ queryKey: qk.claims.all });
    },
  });
}

export function useOpenClaimInvestigation(claimId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { title: string; priority: string; ownerId: string }) =>
      claimsService.openInvestigation(claimId, input),
    onSuccess: (inv) => {
      qc.setQueryData(qk.investigations.detail(inv.id), inv);
      qc.invalidateQueries({ queryKey: qk.claims.detail(claimId) });
      qc.invalidateQueries({ queryKey: qk.investigations.all });
    },
  });
}
