"use client";

import { useQuery } from "@tanstack/react-query";
import { qk } from "../query-keys";
import { dashboardService, healthService } from "../services";

export function useHealth() {
  return useQuery({
    queryKey: qk.health,
    queryFn: () => healthService.get(),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: qk.dashboard,
    queryFn: () => dashboardService.summary(),
    staleTime: 60_000,
  });
}

export function useNavCounts() {
  return useQuery({
    queryKey: qk.navCounts,
    queryFn: () => dashboardService.navCounts(),
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
}
