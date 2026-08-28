"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListParams } from "@/domain";
import { qk } from "../query-keys";
import { investigationsService } from "../services";

export function useInvestigations(params?: ListParams) {
  return useQuery({
    queryKey: qk.investigations.list(params),
    queryFn: () => investigationsService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useInvestigation(id: string | undefined) {
  return useQuery({
    queryKey: qk.investigations.detail(id ?? ""),
    queryFn: () => investigationsService.get(id!),
    enabled: Boolean(id),
  });
}

export function useInvestigationFindings(id: string | undefined) {
  return useQuery({
    queryKey: qk.investigations.findings(id ?? ""),
    queryFn: () => investigationsService.findings(id!),
    enabled: Boolean(id),
  });
}

export function useInvestigationTasks(id: string | undefined) {
  return useQuery({
    queryKey: qk.investigations.tasks(id ?? ""),
    queryFn: () => investigationsService.tasks(id!),
    enabled: Boolean(id),
  });
}

export function useInvestigationTimeline(id: string | undefined) {
  return useQuery({
    queryKey: qk.investigations.timeline(id ?? ""),
    queryFn: () => investigationsService.timeline(id!),
    enabled: Boolean(id),
  });
}

export function useInvestigationAudit(id: string | undefined) {
  return useQuery({
    queryKey: qk.investigations.audit(id ?? ""),
    queryFn: () => investigationsService.audit(id!),
    enabled: Boolean(id),
  });
}

export function useInvestigationNotes(id: string | undefined) {
  return useQuery({
    queryKey: qk.investigations.notes(id ?? ""),
    queryFn: () => investigationsService.notes(id!),
    enabled: Boolean(id),
  });
}

export function useInvestigationEntities(id: string | undefined) {
  return useQuery({
    queryKey: qk.investigations.entities(id ?? ""),
    queryFn: () => investigationsService.entities(id!),
    enabled: Boolean(id),
  });
}

export function useInvestigationEvidence(id: string | undefined) {
  return useQuery({
    queryKey: qk.investigations.evidence(id ?? ""),
    queryFn: () => investigationsService.evidence(id!),
    enabled: Boolean(id),
  });
}

export function useInvestigationAlerts(id: string | undefined) {
  return useQuery({
    queryKey: qk.investigations.alerts(id ?? ""),
    queryFn: () => investigationsService.alerts(id!),
    enabled: Boolean(id),
  });
}
