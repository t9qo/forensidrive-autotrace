"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Car, FileText, Search } from "lucide-react";
import { useDashboardSummary } from "@/api/hooks";
import { PageHeader } from "@/components/primitives/page-header";
import { StatCard } from "@/components/primitives/stat-card";
import { QueryBoundary } from "@/components/primitives/query-boundary";
import { DataTable } from "@/components/primitives/data-table";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  FraudRiskAreaInteractive,
  CategoryBar,
  ActivityEvent,
} from "@/components/domain";
import { dashboardAlertColumns, dashboardClaimColumns } from "./tables";
import { useI18n } from "@/lib/i18n/provider";

const FRAUD_TYPE_AR: Record<string, string> = {
  staged_accident: "حادث مُدبّر",
  exaggerated_damage: "تضخيم أضرار",
  phantom_vehicle: "مركبة وهمية",
  prior_damage: "أضرار سابقة",
  identity_misrepresentation: "انتحال هوية",
  repair_inflation: "تضخيم فواتير الإصلاح",
  jump_in: "ركّاب إضافيون",
  no_fraud_indicators: "لا مؤشرات احتيال",
};

export default function DashboardPage() {
  const query = useDashboardSummary();
  const { locale } = useI18n();
  const router = useRouter();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="لوحة التحكم"
        description="الحالة التشغيلية لفريق التحقيق: المؤشرات، مخاطر الاحتيال، آخر التنبيهات، والنشاط."
      />

      <QueryBoundary query={query}>
        {(d) => (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="المركبات المراقَبة"
                metric={d.kpis.monitoredVehicles}
                icon={Car}
                compact
                onClick={() => router.push("/vehicles")}
              />
              <StatCard
                label="المطالبات النشطة"
                metric={d.kpis.activeClaims}
                icon={FileText}
                onClick={() => router.push("/claims")}
              />
              <StatCard
                label="التحقيقات المفتوحة"
                metric={d.kpis.openInvestigations}
                icon={Search}
                onClick={() => router.push("/investigations")}
              />
              <StatCard
                label="التنبيهات الحرِجة"
                metric={d.kpis.criticalAlerts}
                icon={AlertTriangle}
                onClick={() => router.push("/alerts?f_severity=critical")}
              />
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
              <FraudRiskAreaInteractive
                data={d.fraudRiskOverview.trend}
                flaggedForReview={d.fraudRiskOverview.flaggedForReview}
              />

              <Card>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle className="text-base">المطالبات عالية المخاطر</CardTitle>
                  <Button asChild variant="link" size="sm">
                    <Link href="/claims?f_riskBand=high&f_riskBand=critical">عرض الكل</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <DataTable
                    columns={dashboardClaimColumns(locale)}
                    data={d.highRiskClaims.slice(0, 6)}
                    getRowId={(r) => r.id}
                    onRowClick={(r) => router.push(`/claims/${r.id}`)}
                    emptyTitle="لا توجد مطالبات عالية المخاطر"
                  />
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 2xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.95fr)]">
              <Card>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle className="text-base">آخر تنبيهات Wazuh</CardTitle>
                  <Button asChild variant="link" size="sm">
                    <Link href="/alerts">عرض الكل</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <DataTable
                    columns={dashboardAlertColumns(locale)}
                    data={d.latestAlerts.slice(0, 6)}
                    getRowId={(r) => r.id}
                    onRowClick={(r) => router.push(`/alerts?selected=${r.id}`)}
                    emptyTitle="لا توجد تنبيهات حديثة"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">توزيع أنواع الاحتيال</CardTitle>
                </CardHeader>
                <CardContent>
                  <CategoryBar
                    data={d.fraudTypeDistribution.map((f) => ({
                      label: FRAUD_TYPE_AR[f.type] ?? f.type,
                      count: f.count,
                    }))}
                  />
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">النشاط الأخير</CardTitle>
              </CardHeader>
              <CardContent>
                {d.recentActivity.length === 0 ? (
                  <p className="text-sm text-muted-foreground">لا يوجد نشاط حديث.</p>
                ) : (
                  <div className="flex flex-col gap-1">
                    {d.recentActivity.map((ev, i) => (
                      <ActivityEvent key={ev.id} event={ev} connected={i < d.recentActivity.length - 1} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
