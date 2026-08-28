"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { ListParams, ScenarioInputs } from "@/domain";
import { qk } from "../query-keys";
import {
  accidentsService,
  alertsService,
  entitiesService,
  evidenceService,
  reportsService,
  scenariosService,
  usersService,
  vehiclesService,
} from "../services";

/* --- Vehicles ------------------------------------------------------- */
export function useVehicles(params?: ListParams) {
  return useQuery({
    queryKey: qk.vehicles.list(params),
    queryFn: () => vehiclesService.list(params),
    placeholderData: keepPreviousData,
  });
}
export function useVehicle(id: string | undefined) {
  return useQuery({
    queryKey: qk.vehicles.detail(id ?? ""),
    queryFn: () => vehiclesService.get(id!),
    enabled: Boolean(id),
  });
}
export function useVehicleTelematics(id: string | undefined) {
  return useQuery({
    queryKey: qk.vehicles.telematics(id ?? ""),
    queryFn: () => vehiclesService.telematics(id!),
    enabled: Boolean(id),
  });
}

/* --- Accidents ----------------------------------------------------- */
export function useAccidents(params?: ListParams) {
  return useQuery({
    queryKey: qk.accidents.list(params),
    queryFn: () => accidentsService.list(params),
    placeholderData: keepPreviousData,
  });
}
export function useAccident(id: string | undefined) {
  return useQuery({
    queryKey: qk.accidents.detail(id ?? ""),
    queryFn: () => accidentsService.get(id!),
    enabled: Boolean(id),
  });
}

/* --- Alerts ------------------------------------------------------- */
export function useAlerts(params?: ListParams) {
  return useQuery({
    queryKey: qk.alerts.list(params),
    queryFn: () => alertsService.list(params),
    placeholderData: keepPreviousData,
  });
}
export function useAlert(id: string | undefined) {
  return useQuery({
    queryKey: qk.alerts.detail(id ?? ""),
    queryFn: () => alertsService.get(id!),
    enabled: Boolean(id),
  });
}
export function useAlertBreakdown() {
  return useQuery({
    queryKey: qk.alerts.breakdown,
    queryFn: () => alertsService.breakdown(),
    staleTime: 60_000,
  });
}

/* --- Evidence -------------------------------------------------- */
export function useEvidenceList(params?: ListParams) {
  return useQuery({
    queryKey: qk.evidence.list(params),
    queryFn: () => evidenceService.list(params),
    placeholderData: keepPreviousData,
  });
}
export function useEvidence(id: string | undefined) {
  return useQuery({
    queryKey: qk.evidence.detail(id ?? ""),
    queryFn: () => evidenceService.get(id!),
    enabled: Boolean(id),
  });
}
export function useEvidenceCustody(id: string | undefined) {
  return useQuery({
    queryKey: qk.evidence.custody(id ?? ""),
    queryFn: () => evidenceService.custody(id!),
    enabled: Boolean(id),
  });
}
export function useVerifyEvidence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => evidenceService.verify(id),
    onSuccess: (evidence) => {
      qc.setQueryData(qk.evidence.detail(evidence.id), evidence);
      qc.invalidateQueries({ queryKey: qk.evidence.all });
    },
  });
}

/* --- Entities ------------------------------------------------ */
export function useEntities(params?: ListParams) {
  return useQuery({
    queryKey: qk.entities.list(params),
    queryFn: () => entitiesService.list(params),
    placeholderData: keepPreviousData,
  });
}
export function useEntityGraph(scope: string) {
  return useQuery({
    queryKey: qk.entities.graph(scope),
    queryFn: () => entitiesService.graph(scope),
  });
}

/* --- Scenarios --------------------------------------------- */
export function useScenarios() {
  return useQuery({ queryKey: qk.scenarios.list, queryFn: () => scenariosService.list() });
}
export function useRunScenario() {
  return useMutation({
    mutationFn: ({ scenarioId, inputs }: { scenarioId: string; inputs: ScenarioInputs }) =>
      scenariosService.run(scenarioId, inputs),
  });
}

/* --- Reports ---------------------------------------------- */
export function useReports(params?: ListParams) {
  return useQuery({
    queryKey: qk.reports.list(params),
    queryFn: () => reportsService.list(params),
    placeholderData: keepPreviousData,
  });
}

/* --- Users ------------------------------------------------ */
export function useUsers(params?: ListParams) {
  return useQuery({
    queryKey: qk.users.list(params),
    queryFn: () => usersService.list(params),
    placeholderData: keepPreviousData,
  });
}
export function useCurrentUser() {
  return useQuery({ queryKey: qk.users.me, queryFn: () => usersService.me() });
}
export function useAssignUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      usersService.assignRole(userId, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.users.all }),
  });
}
