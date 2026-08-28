"use client";

import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { Car, CarFront, RefreshCw, ShieldAlert, UserPlus } from "lucide-react";
import { useClaim, useClaimRisk, useVehicle } from "@/api/hooks";
import {
  useAssignClaimInvestigator,
  useGenerateClaimRisk,
  useOpenClaimInvestigation,
} from "@/api/hooks";
import {
  useClaimTimeline,
  useClaimEvidence,
  useClaimAlerts,
  useClaimEntities,
  useClaimNotes,
  useClaimAudit,
} from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/primitives/page-header";
import { QueryBoundary } from "@/components/primitives/query-boundary";
import { DataTable } from "@/components/primitives/data-table";
import {
  ClaimSummary,
  RiskScore,
  InvestigationTimeline,
  EntityRelations,
  NoteList,
  AuditLogList,
  AssignInvestigatorDialog,
  OpenInvestigationDialog,
  evidenceColumns,
  alertColumns,
} from "@/components/domain";
import { TabNav, useTabParam } from "@/components/shell/tab-nav";
import { useI18n } from "@/lib/i18n/provider";

export default function ClaimWorkspacePage({
  params,
}: {
  params: Promise<{ claimId: string }>;
}) {
  const { claimId } = use(params);
  const { locale } = useI18n();
  const claimQuery = useClaim(claimId);
  const riskQuery = useClaimRisk(claimId);
  const vehicleQuery = useVehicle(claimQuery.data?.vehicleId);
  const vehicleLabel = vehicleQuery.data
    ? `${vehicleQuery.data.make} ${vehicleQuery.data.model} ${vehicleQuery.data.year}`
    : undefined;

  const generateRisk = useGenerateClaimRisk(claimId);
  const assignInvestigator = useAssignClaimInvestigator(claimId);
  const openInvestigation = useOpenClaimInvestigation(claimId);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [openInvOpen, setOpenInvOpen] = React.useState(false);

  const timeline = useClaimTimeline(claimId);
  const evidence = useClaimEvidence(claimId);
  const alerts = useClaimAlerts(claimId);
  const entities = useClaimEntities(claimId);
  const notes = useClaimNotes(claimId);
  const audit = useClaimAudit(claimId);

  const tabs = [
    { key: "overview", label: "نظرة عامة" },
    { key: "timeline", label: "الجدول الزمني", count: timeline.data?.length },
    { key: "evidence", label: "الأدلة", count: evidence.data?.length },
    { key: "alerts", label: "تنبيهات Wazuh", count: alerts.data?.length },
    { key: "entities", label: "العناصر", count: entities.data?.length },
    { key: "notes", label: "الملاحظات", count: notes.data?.length },
    { key: "audit", label: "سجل التدقيق", count: audit.data?.length },
  ];
  const { active, setTab } = useTabParam(tabs);

  return (
    <QueryBoundary query={claimQuery}>
      {(claim) => {
        const risk = riskQuery.data ?? claim.fraudRisk;
        return (
          <div className="flex flex-col gap-4">
            <PageHeader
              title={
                <span className="inline-flex items-center gap-2">
                  مساحة عمل المطالبة
                </span>
              }
              description="واجهة التحقيق في مطالبة تأمين واحدة."
              actions={
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateRisk.mutate()}
                    disabled={generateRisk.isPending}
                  >
                    <RefreshCw className="size-3.5" />
                    إعادة احتساب المخاطر
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setAssignOpen(true)}>
                    <UserPlus className="size-3.5" />
                    إسناد محقق
                  </Button>
                  {claim.linkedCaseId ? (
                    <Button asChild size="sm">
                      <Link href={`/investigations/${claim.linkedCaseId}`}>
                        <ShieldAlert className="size-3.5" />
                        فتح القضية
                      </Link>
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => setOpenInvOpen(true)}>
                      <ShieldAlert className="size-3.5" />
                      فتح تحقيق
                    </Button>
                  )}
                </>
              }
            />

            <ClaimSummary claim={claim} vehicleLabel={vehicleLabel} />

            <TabNav tabs={tabs} active={active} onChange={setTab} />

            {active === "overview" && (
              <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                <RiskScore score={risk} />
                <Card className="flex flex-col gap-2 p-4">
                  <h3 className="text-sm font-semibold">روابط سريعة</h3>
                  <div className="flex flex-col gap-2 text-sm">
                    <Link
                      href={`/vehicles/${claim.vehicleId}`}
                      className="inline-flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <Car className="size-3.5 shrink-0" />
                      {vehicleLabel ?? "المركبة المرتبطة"}
                    </Link>
                    {claim.accidentId && (
                      <Link
                        href={`/accidents/${claim.accidentId}`}
                        className="inline-flex items-center gap-1.5 text-primary hover:underline"
                      >
                        <CarFront className="size-3.5 shrink-0" />
                        سجل الحادث
                      </Link>
                    )}
                    {claim.linkedCaseId && (
                      <Link
                        href={`/investigations/${claim.linkedCaseId}`}
                        className="inline-flex items-center gap-1.5 text-primary hover:underline"
                      >
                        <ShieldAlert className="size-3.5 shrink-0" />
                        قضية التحقيق
                      </Link>
                    )}
                  </div>
                </Card>
              </div>
            )}

            {active === "timeline" && (
              <QueryBoundary query={timeline} emptyTitle="لا توجد أحداث زمنية">
                {(events) => <InvestigationTimeline events={events} />}
              </QueryBoundary>
            )}

            {active === "evidence" && (
              <QueryBoundary
                query={evidence}
                emptyTitle="لا توجد أدلة"
                emptyDescription="تُضاف الأدلة من مساحة عمل التحقيق المرتبطة."
              >
                {(rows) => (
                  <DataTable
                    columns={evidenceColumns(locale)}
                    data={rows}
                    getRowId={(r) => r.id}
                    onRowClick={(r) => {
                      window.location.href = `/evidence/${r.id}`;
                    }}
                  />
                )}
              </QueryBoundary>
            )}

            {active === "alerts" && (
              <QueryBoundary query={alerts} emptyTitle="لا توجد تنبيهات مرتبطة">
                {(rows) => (
                  <DataTable
                    columns={alertColumns(locale, { hideCase: true })}
                    data={rows}
                    getRowId={(r) => r.id}
                    onRowClick={(r) => {
                      window.location.href = `/alerts?selected=${r.id}`;
                    }}
                  />
                )}
              </QueryBoundary>
            )}

            {active === "entities" && (
              <QueryBoundary query={entities} emptyTitle="لا توجد عناصر مرتبطة">
                {(rows) => <EntityRelations entities={rows} />}
              </QueryBoundary>
            )}

            {active === "notes" && (
              <QueryBoundary query={notes} emptyTitle="لا توجد ملاحظات">
                {(rows) => <NoteList notes={rows} />}
              </QueryBoundary>
            )}

            {active === "audit" && (
              <QueryBoundary query={audit} emptyTitle="لا توجد سجلات تدقيق">
                {(rows) => <AuditLogList entries={rows} />}
              </QueryBoundary>
            )}

            <AssignInvestigatorDialog
              open={assignOpen}
              onOpenChange={setAssignOpen}
              mutation={assignInvestigator}
              onSubmit={(id) => assignInvestigator.mutateAsync(id)}
            />
            <OpenInvestigationDialog
              open={openInvOpen}
              onOpenChange={setOpenInvOpen}
              claimId={claim.claimId}
              mutation={openInvestigation}
              onSubmit={(input) => openInvestigation.mutateAsync(input)}
            />
          </div>
        );
      }}
    </QueryBoundary>
  );
}
