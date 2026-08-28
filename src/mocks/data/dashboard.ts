import type { DashboardSummary } from "@/domain";
import { isoMinus, MOCK_NOW } from "../lib";
import { MOCK_CLAIMS, MOCK_FRAUD_TYPE_DISTRIBUTION, toClaimListItem } from "./claims";
import { MOCK_ALERTS } from "./alerts";
import { compareSeverity } from "@/lib/constants/severity";
import { MOCK_ACTIVITY } from "./activity";
import { WazuhAlertListItem } from "@/domain";

function toAlertListItem(a: (typeof MOCK_ALERTS)[number]) {
  return WazuhAlertListItem.parse(a);
}

export function buildDashboardSummary(): DashboardSummary {
  const highRisk = [...MOCK_CLAIMS]
    .filter((c) => c.fraudRisk.value >= 60 && ["submitted", "under_review", "investigating"].includes(c.status))
    .sort((a, b) => b.fraudRisk.value - a.fraudRisk.value)
    .map(toClaimListItem);

  const latestAlerts = [...MOCK_ALERTS]
    .sort((a, b) => {
      const sev = compareSeverity(a.severity, b.severity);
      if (sev !== 0) return sev;
      return +new Date(b.timestamp) - +new Date(a.timestamp);
    })
    .slice(0, 6)
    .map(toAlertListItem);

  return {
    generatedAt: MOCK_NOW.toISOString(),
    kpis: {
      monitoredVehicles: {
        value: 1284,
        delta: 32,
        deltaWindowDays: 30,
        trend: "up",
        higherIsBetter: true,
      },
      activeClaims: {
        value: 47,
        delta: -4,
        deltaWindowDays: 7,
        trend: "down",
        higherIsBetter: true,
      },
      openInvestigations: {
        value: 12,
        delta: 3,
        deltaWindowDays: 7,
        trend: "up",
        higherIsBetter: false,
      },
      criticalAlerts: {
        value: 6,
        delta: 2,
        deltaWindowDays: 1,
        trend: "up",
        higherIsBetter: false,
      },
    },
    fraudRiskOverview: {
      byBand: [
        { band: "low", count: 28 },
        { band: "medium", count: 11 },
        { band: "high", count: 5 },
        { band: "critical", count: 3 },
      ],
      trend: Array.from({ length: 12 }).map((_, i) => ({
        t: isoMinus({ days: (11 - i) * 7 }),
        value: 38 + Math.round(Math.sin(i / 2) * 6) + (i > 8 ? 7 : 0),
      })),
      flaggedForReview: 8,
    },
    highRiskClaims: highRisk,
    latestAlerts,
    fraudTypeDistribution: MOCK_FRAUD_TYPE_DISTRIBUTION,
    recentActivity: MOCK_ACTIVITY.slice(0, 6),
  };
}
