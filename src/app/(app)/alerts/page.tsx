"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useAlerts, useAlert, useAlertBreakdown } from "@/api/hooks";
import { investigationsService } from "@/api/services";
import { qk } from "@/api/query-keys";
import { PageHeader } from "@/components/primitives/page-header";
import { DataToolbar } from "@/components/primitives/data-toolbar";
import { DataTable, TablePagination } from "@/components/primitives/data-table";
import { SeverityFilter } from "@/components/primitives/facet-filter";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { SeverityBar, alertColumns, AlertInspector, LinkToCaseDialog } from "@/components/domain";
import { useTableQuery } from "@/lib/hooks/use-table-query";
import { useI18n } from "@/lib/i18n/provider";
import { useMutation } from "@tanstack/react-query";
import { toast } from "@/stores/toast";

export default function WazuhAlertsPage() {
  const { locale } = useI18n();
  const tq = useTableQuery({ sort: "timestamp", order: "desc" });
  const alertsQuery = useAlerts(tq.params);
  const breakdown = useAlertBreakdown();
  const qc = useQueryClient();

  const sp = useSearchParams();
  const [selectedId, setSelectedId] = React.useState<string | null>(sp.get("selected"));
  const selected = useAlert(selectedId ?? undefined);
  const [linkTarget, setLinkTarget] = React.useState<{ id: string; label: string } | null>(null);

  const linkMutation = useMutation({
    mutationFn: ({ caseId, alertId }: { caseId: string; alertId: string }) =>
      investigationsService.linkAlert(caseId, alertId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.alerts.all });
      setLinkTarget(null);
      setSelectedId(null);
    },
  });

  const agents = React.useMemo(() => {
    const set = new Set((alertsQuery.data?.items ?? []).map((a) => a.agent.name));
    return [...set].map((n) => ({ value: n, label: n }));
  }, [alertsQuery.data]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="تنبيهات Wazuh"
        description="واجهة الأحداث الأمنية التشغيلية: تصفية بالخطورة، فرز، بحث، وربط بالقضايا."
      />

      {breakdown.data && (
        <Card className="p-4">
          <SeverityBar data={breakdown.data} />
        </Card>
      )}

      <DataToolbar
        search={tq.q}
        onSearchChange={tq.setSearch}
        searchPlaceholder="بحث في القاعدة والوصف والأصل…"
        hasActiveFilters={tq.hasActiveFilters}
        onClearFilters={tq.clearFilters}
        resultCount={alertsQuery.data?.total}
      >
        <SeverityFilter active={tq.filters.severity ?? []} onToggle={tq.toggleFilter} />
        <Select
          aria-label="الحالة"
          placeholder="كل الحالات"
          value={tq.filters.status?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("status", v ? [v] : [])}
          options={[
            { value: "new", label: "جديد" },
            { value: "acknowledged", label: "تم الإقرار" },
            { value: "in_investigation", label: "قيد التحقيق" },
            { value: "closed", label: "مغلق" },
            { value: "false_positive", label: "إنذار خاطئ" },
          ]}
          className="w-[9rem]"
        />
        {agents.length > 0 && (
          <Select
            aria-label="الوكيل"
            placeholder="كل الوكلاء"
            value={tq.filters.agent?.[0] ?? ""}
            onValueChange={(v) => tq.setFilter("agent", v ? [v] : [])}
            options={agents}
            className="w-[11rem]"
          />
        )}
      </DataToolbar>

      <DataTable
        columns={alertColumns(locale)}
        data={alertsQuery.data?.items}
        isLoading={alertsQuery.isPending}
        error={alertsQuery.error}
        onRetry={() => void alertsQuery.refetch()}
        getRowId={(r) => r.id}
        sort={tq.sort}
        order={tq.order}
        onSort={tq.setSort}
        onRowClick={(r) => setSelectedId(r.id)}
        emptyTitle="لا توجد تنبيهات مطابقة"
      />

      {alertsQuery.data && (
        <TablePagination
          page={alertsQuery.data.page}
          pageSize={alertsQuery.data.pageSize}
          total={alertsQuery.data.total}
          totalPages={alertsQuery.data.totalPages}
          onPageChange={tq.setPage}
          onPageSizeChange={tq.setPageSize}
        />
      )}

      <AlertInspector
        alert={selected.data}
        onClose={() => setSelectedId(null)}
        onLinkToCase={(a) => setLinkTarget({ id: a.id, label: a.ruleId })}
      />

      <LinkToCaseDialog
        open={Boolean(linkTarget)}
        onOpenChange={(v) => !v && setLinkTarget(null)}
        alertLabel={linkTarget?.label ?? ""}
        mutation={linkMutation}
        onSubmit={(caseId) =>
          linkMutation
            .mutateAsync({ caseId, alertId: linkTarget!.id })
            .then(() => toast.success("تم ربط التنبيه"))
        }
      />
    </div>
  );
}
