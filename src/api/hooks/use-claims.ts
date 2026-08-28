"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListParams } from "@/domain";
import { qk } from "../query-keys";
import { claimsService } from "../services";

export function useClaims(params?: ListParams) {
  return useQuery({
    queryKey: qk.claims.list(params),
    queryFn: () => claimsService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useClaim(id: string | undefined) {
  return useQuery({
    queryKey: qk.claims.detail(id ?? ""),
    queryFn: () => claimsService.get(id!),
    enabled: Boolean(id),
  });
}

export function useClaimRisk(id: string | undefined) {
  return useQuery({
    queryKey: qk.claims.risk(id ?? ""),
    queryFn: () => claimsService.risk(id!),
    enabled: Boolean(id),
  });
}

export function useClaimTimeline(id: string | undefined) {
  return useQuery({
    queryKey: qk.claims.timeline(id ?? ""),
    queryFn: () => claimsService.timeline(id!),
    enabled: Boolean(id),
  });
}

export function useClaimEvidence(id: string | undefined) {
  return useQuery({
    queryKey: qk.claims.evidence(id ?? ""),
    queryFn: () => claimsService.evidence(id!),
    enabled: Boolean(id),
  });
}

export function useClaimAlerts(id: string | undefined) {
  return useQuery({
    queryKey: qk.claims.alerts(id ?? ""),
    queryFn: () => claimsService.alerts(id!),
    enabled: Boolean(id),
  });
}

export function useClaimEntities(id: string | undefined) {
  return useQuery({
    queryKey: qk.claims.entities(id ?? ""),
    queryFn: () => claimsService.entities(id!),
    enabled: Boolean(id),
  });
}

export function useClaimNotes(id: string | undefined) {
  return useQuery({
    queryKey: qk.claims.notes(id ?? ""),
    queryFn: () => claimsService.notes(id!),
    enabled: Boolean(id),
  });
}

export function useClaimAudit(id: string | undefined) {
  return useQuery({
    queryKey: qk.claims.audit(id ?? ""),
    queryFn: () => claimsService.audit(id!),
    enabled: Boolean(id),
  });
}
