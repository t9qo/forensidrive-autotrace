"use client";

import * as React from "react";
import { use } from "react";
import Link from "next/link";
import {
  ArrowUpCircle,
  FileBarChart,
  FilePlus2,
  Flag,
  Link2,
  MoreHorizontal,
  UserPlus,
  Workflow,
} from "lucide-react";
import {
  useInvestigation,
  useInvestigationFindings,
  useInvestigationTasks,
  useInvestigationTimeline,
  useInvestigationAudit,
  useInvestigationNotes,
  useInvestigationEntities,
  useInvestigationEvidence,
  useInvestigationAlerts,
  useClaim,
} from "@/api/hooks";
import {
  useTransitionInvestigation,
  useAddFinding,
  useAddNote,
  useAssignAnalyst,
  useLinkAlert,
  useUploadEvidence,
} from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/primitives/page-header";
import { QueryBoundary } from "@/components/primitives/query-boundary";
import { DataTable } from "@/components/primitives/data-table";
import {
  CaseSummary,
  RiskScoreCompact,
  InvestigationTimeline,
  EntityRelations,
  NoteList,
  AuditLogList,
  FindingCard,
  TaskStatusBadge,
  evidenceColumns,
  alertColumns,
  ChangeStatusDialog,
  AddFindingDialog,
  AddNoteDialog,
  AssignAnalystDialog,
  LinkAlertDialog,
  UploadEvidenceDialog,
  GenerateReportDialog,
} from "@/components/domain";
import { TabNav, useTabParam } from "@/components/shell/tab-nav";
import { CASE_TRANSITIONS } from "@/lib/constants/status";
import { useI18n } from "@/lib/i18n/provider";
import { formatRelativeTime } from "@/lib/format";
import { toast } from "@/stores/toast";

export default function InvestigationWorkspacePage({
  params,
}: {
  params: Promise<{ caseId: string }>;
}) {
  const { caseId } = use(params);
  const { locale } = useI18n();
  const invQuery = useInvestigation(caseId);

  const findings = useInvestigationFindings(caseId);
  const tasks = useInvestigationTasks(caseId);
  const timeline = useInvestigationTimeline(caseId);
  const audit = useInvestigationAudit(caseId);
  const notes = useInvestigationNotes(caseId);
  const entities = useInvestigationEntities(caseId);
  const evidence = useInvestigationEvidence(caseId);
  const alerts = useInvestigationAlerts(caseId);

  const transition = useTransitionInvestigation(caseId);
  const addFinding = useAddFinding(caseId);
  const addNote = useAddNote(caseId);
  const assignAnalyst = useAssignAnalyst(caseId);
  const linkAlert = useLinkAlert(caseId);
  const uploadEvidence = useUploadEvidence(caseId);

  const [dialog, setDialog] = React.useState<
    null | "status" | "finding" | "note" | "analyst" | "alert" | "evidence" | "report"
  >(null);

  const linkedClaim = useClaim(invQuery.data?.linkedClaimId);

  const tabs = [
    { key: "overview", label: "نظرة عامة" },
    { key: "findings", label: "الاستنتاجات", count: findings.data?.length },
    { key: "evidence", label: "الأدلة", count: evidence.data?.length },
    { key: "alerts", label: "التنبيهات", count: alerts.data?.length },
    { key: "entities", label: "العناصر", count: entities.data?.length },
    { key: "timeline", label: "الجدول الزمني", count: timeline.data?.length },
    { key: "tasks", label: "المهام", count: tasks.data?.length },
    { key: "notes", label: "الملاحظات", count: notes.data?.length },
    { key: "audit", label: "سجل التدقيق", count: audit.data?.length },
  ];
  const { active, setTab } = useTabParam(tabs);

  return (
    <QueryBoundary query={invQuery}>
      {(inv) => {
        const canEscalate = CASE_TRANSITIONS[inv.status].includes("escalated");
        return (
          <div className="flex flex-col gap-4">
            <PageHeader
              title="مساحة عمل التحقيق"
              description="نظام إدارة قضايا التحقيق الجنائي وكشف الاحتيال."
              actions={
                <>
                  {/* Primary, high-frequency case-work actions stay visible. */}
                  <Button variant="outline" size="sm" onClick={() => setDialog("finding")}>
                    <Flag className="size-3.5" />
                    إضافة استنتاج
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDialog("evidence")}>
                    <FilePlus2 className="size-3.5" />
                    إضافة دليل
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDialog("status")}>
                    <Workflow className="size-3.5" />
                    تغيير الحالة
                  </Button>
                  {/* Lower-frequency actions in a compact overflow menu. */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" aria-label="إجراءات أخرى">
                        <MoreHorizontal className="size-4" />
                        المزيد
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-[12rem]">
                      <DropdownMenuItem onSelect={() => setDialog("alert")}>
                        <Link2 className="size-4" />
                        ربط تنبيه
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setDialog("analyst")}>
                        <UserPlus className="size-4" />
                        إسناد محلل
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={!canEscalate || transition.isPending}
                        onSelect={() =>
                          transition
                            .mutateAsync({
                              version: inv.version ?? 1,
                              toStatus: "escalated",
                              reason: "تصعيد سريع من مساحة عمل التحقيق",
                            })
                            .then(() => toast.warning("تم تصعيد القضية"))
                            .catch((e) => toast.error("تعذّر التصعيد", e?.message))
                        }
                      >
                        <ArrowUpCircle className="size-4" />
                        تصعيد
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => setDialog("report")}>
                        <FileBarChart className="size-4" />
                        إنشاء تقرير
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              }
            />

            <CaseSummary investigation={inv} />

            <TabNav tabs={tabs} active={active} onChange={setTab} />

            {active === "overview" && (
              <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
                <div className="flex flex-col gap-4">
                  {inv.linkedClaimId && (
                    <Card className="flex flex-col gap-2 p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">المطالبة المرتبطة</h3>
                        <Link
                          href={`/claims/${inv.linkedClaimId}`}
                          className="text-xs text-primary hover:underline"
                        >
                          فتح
                        </Link>
                      </div>
                      {linkedClaim.data ? (
                        <div className="flex items-center justify-between">
                          <span className="technical-value text-sm">{linkedClaim.data.claimId}</span>
                          <RiskScoreCompact
                            value={linkedClaim.data.fraudRisk.value}
                            band={linkedClaim.data.fraudRisk.band}
                          />
                        </div>
                      ) : (
                        <span className="technical-value text-sm">{inv.linkedClaimId}</span>
                      )}
                    </Card>
                  )}
                  <Card className="flex flex-col gap-2 p-4">
                    <h3 className="text-sm font-semibold">المهام المفتوحة</h3>
                    {(tasks.data ?? []).filter((t) => t.status !== "done").slice(0, 5).map((task) => (
                      <div key={task.id} className="flex items-center justify-between text-xs">
                        <span className="line-clamp-1">{task.title}</span>
                        <TaskStatusBadge status={task.status} />
                      </div>
                    ))}
                    {(tasks.data ?? []).filter((t) => t.status !== "done").length === 0 && (
                      <span className="text-xs text-muted-foreground">لا مهام مفتوحة</span>
                    )}
                  </Card>
                </div>
                <Card className="flex flex-col gap-2 p-4">
                  <h3 className="text-sm font-semibold">آخر الاستنتاجات</h3>
                  {(findings.data ?? []).slice(0, 3).map((f) => (
                    <FindingCard key={f.id} finding={f} compact />
                  ))}
                  {(findings.data ?? []).length === 0 && (
                    <span className="text-xs text-muted-foreground">لا توجد استنتاجات بعد</span>
                  )}
                </Card>
              </div>
            )}

            {active === "findings" && (
              <QueryBoundary query={findings} emptyTitle="لا توجد استنتاجات">
                {(rows) => (
                  <div className="flex flex-col gap-3">
                    {rows.map((f) => (
                      <FindingCard key={f.id} finding={f} />
                    ))}
                  </div>
                )}
              </QueryBoundary>
            )}

            {active === "evidence" && (
              <QueryBoundary query={evidence} emptyTitle="لا توجد أدلة في هذه القضية">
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
                  <DataTable columns={alertColumns(locale, { hideCase: true })} data={rows} getRowId={(r) => r.id} />
                )}
              </QueryBoundary>
            )}

            {active === "entities" && (
              <QueryBoundary query={entities} emptyTitle="لا توجد عناصر مرتبطة">
                {(rows) => <EntityRelations entities={rows} />}
              </QueryBoundary>
            )}

            {active === "timeline" && (
              <QueryBoundary query={timeline} emptyTitle="لا توجد أحداث زمنية">
                {(events) => <InvestigationTimeline events={events} />}
              </QueryBoundary>
            )}

            {active === "tasks" && (
              <QueryBoundary query={tasks} emptyTitle="لا توجد مهام">
                {(rows) => (
                  <Card className="flex flex-col divide-y divide-border/70 p-0">
                    {rows.map((task) => (
                      <div key={task.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5 text-sm">
                        <TaskStatusBadge status={task.status} />
                        <span className="line-clamp-1">{task.title}</span>
                        <span className="ms-auto text-2xs text-muted-foreground">
                          {task.assignee?.name ?? "غير مُسند"}
                          {task.dueAt && ` · يستحق ${formatRelativeTime(task.dueAt, locale)}`}
                        </span>
                      </div>
                    ))}
                  </Card>
                )}
              </QueryBoundary>
            )}

            {active === "notes" && (
              <div className="flex flex-col gap-3">
                <div className="flex justify-end">
                  <Button size="sm" variant="outline" onClick={() => setDialog("note")}>
                    إضافة ملاحظة
                  </Button>
                </div>
                <QueryBoundary query={notes} emptyTitle="لا توجد ملاحظات">
                  {(rows) => <NoteList notes={rows} />}
                </QueryBoundary>
              </div>
            )}

            {active === "audit" && (
              <QueryBoundary query={audit} emptyTitle="لا توجد سجلات تدقيق">
                {(rows) => <AuditLogList entries={rows} />}
              </QueryBoundary>
            )}

            {/* Dialogs */}
            <ChangeStatusDialog
              open={dialog === "status"}
              onOpenChange={(v) => setDialog(v ? "status" : null)}
              investigation={inv}
              mutation={transition}
              onSubmit={(input) =>
                transition.mutateAsync({ version: inv.version ?? 1, ...input })
              }
            />
            <AddFindingDialog
              open={dialog === "finding"}
              onOpenChange={(v) => setDialog(v ? "finding" : null)}
              mutation={addFinding}
              onSubmit={(input) => addFinding.mutateAsync(input)}
            />
            <AddNoteDialog
              open={dialog === "note"}
              onOpenChange={(v) => setDialog(v ? "note" : null)}
              mutation={addNote}
              onSubmit={(input) => addNote.mutateAsync(input)}
            />
            <AssignAnalystDialog
              open={dialog === "analyst"}
              onOpenChange={(v) => setDialog(v ? "analyst" : null)}
              mutation={assignAnalyst}
              memberIds={inv.memberIds ?? []}
              onSubmit={(id) => assignAnalyst.mutateAsync(id)}
            />
            <LinkAlertDialog
              open={dialog === "alert"}
              onOpenChange={(v) => setDialog(v ? "alert" : null)}
              mutation={linkAlert}
              linkedAlertIds={inv.linkedAlertIds}
              onSubmit={(id) => linkAlert.mutateAsync(id)}
            />
            <UploadEvidenceDialog
              open={dialog === "evidence"}
              onOpenChange={(v) => setDialog(v ? "evidence" : null)}
              mutation={uploadEvidence}
              onSubmit={(input) => uploadEvidence.mutateAsync(input)}
            />
            <GenerateReportDialog
              open={dialog === "report"}
              onOpenChange={(v) => setDialog(v ? "report" : null)}
              caseRef={inv.caseId}
            />
          </div>
        );
      }}
    </QueryBoundary>
  );
}
