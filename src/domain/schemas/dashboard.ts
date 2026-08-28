import { z } from "zod";
import { IsoDateTime, KpiMetric, RiskBand, TimeSeriesPoint } from "./common";
import { ClaimListItem, FraudTypeDistribution } from "./claim";
import { WazuhAlertListItem } from "./alert";
import { ActivityEvent } from "./activity";

/** Everything the Dashboard needs to communicate operational state in ~5s. */
export const DashboardSummary = z.object({
  generatedAt: IsoDateTime,
  kpis: z.object({
    monitoredVehicles: KpiMetric,
    activeClaims: KpiMetric,
    openInvestigations: KpiMetric,
    criticalAlerts: KpiMetric,
  }),
  fraudRiskOverview: z.object({
    byBand: z.array(z.object({ band: RiskBand, count: z.number().int().nonnegative() })),
    /** Mean fraud-risk score of active claims over time. */
    trend: z.array(TimeSeriesPoint),
    flaggedForReview: z.number().int().nonnegative(),
  }),
  highRiskClaims: z.array(ClaimListItem),
  latestAlerts: z.array(WazuhAlertListItem),
  fraudTypeDistribution: z.array(FraudTypeDistribution),
  recentActivity: z.array(ActivityEvent),
});
export type DashboardSummary = z.infer<typeof DashboardSummary>;
