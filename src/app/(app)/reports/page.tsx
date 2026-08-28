"use client";

import { useRouter } from "next/navigation";
import type { ReportItem } from "@/api/services";
import { useReports } from "@/api/hooks";
import type { DataColumn } from "@/components/primitives/data-table";
import { PageHeader } from "@/components/primitives/page-header";
import { DataToolbar } from "@/components/primitives/data-toolbar";
import { DataTable } from "@/components/primitives/data-table";
import { QueryBoundary } from "@/components/primitives/query-boundary";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { useTableQuery } from "@/lib/hooks/use-table-query";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate } from "@/lib/format";

const TYPE_AR: Record<string, string> = {
  preliminary: "أولي",
  final: "نهائي",
  evidence_summary: "ملخص أدلة",
  referral: "إحالة",
};

const STATUS_META: Record<string, { label: string; variant: "muted" | "warning" | "success" | "info" }> = {
  draft: { label: "مسودة", variant: "muted" },
  in_review: { label: "قيد المراجعة", variant: "warning" },
  approved: { label: "معتمد", variant: "success" },
  published: { label: "منشور", variant: "info" },
};

export default function ReportsPage() {
  const { locale } = useI18n();
  const router = useRouter();
  const tq = useTableQuery({ sort: "generatedAt", order: "desc" });
  const query = useReports(tq.params);

  const columns: DataColumn<ReportItem>[] = [
    { id: "title", header: "العنوان", cell: ({ row }) => <span className="line-clamp-1 text-sm">{row.original.title}</span> },
    {
      id: "case",
      header: "القضية",
      cell: ({ row }) =>
        row.original.investigationId ? (
          <TechnicalValue value={row.original.investigationId} kind="case_id" copyable={false} />
        ) : (
          "—"
        ),
    },
    {
      id: "type",
      header: "النوع",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {TYPE_AR[row.original.type ?? ""] ?? row.original.type ?? "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "الحالة",
      cell: ({ row }) => {
        const meta = STATUS_META[row.original.status ?? ""];
        return meta ? <Badge variant={meta.variant}>{meta.label}</Badge> : <span className="text-2xs text-muted-foreground">—</span>;
      },
    },
    { id: "by", header: "المُنشئ", cell: ({ row }) => <span className="text-xs">{row.original.generatedBy ?? "—"}</span> },
    {
      id: "at",
      header: "تاريخ الإنشاء",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-2xs text-muted-foreground">
          {row.original.generatedAt ? formatDate(row.original.generatedAt, locale) : "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="التقارير"
        description="تقارير التحقيق المُنشأة، النوع، وحالة الاعتماد."
      />

      <DataToolbar
        search={tq.q}
        onSearchChange={tq.setSearch}
        searchPlaceholder="بحث بالعنوان أو القضية…"
        hasActiveFilters={tq.hasActiveFilters}
        onClearFilters={tq.clearFilters}
      >
        <Select
          aria-label="النوع"
          placeholder="كل الأنواع"
          value={tq.filters.type?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("type", v ? [v] : [])}
          options={Object.entries(TYPE_AR).map(([value, label]) => ({ value, label }))}
          className="w-[9rem]"
        />
        <Select
          aria-label="الحالة"
          placeholder="كل الحالات"
          value={tq.filters.status?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("status", v ? [v] : [])}
          options={Object.entries(STATUS_META).map(([value, m]) => ({ value, label: m.label }))}
          className="w-[9rem]"
        />
      </DataToolbar>

      <QueryBoundary query={query} emptyTitle="لا توجد تقارير">
        {(rows) => (
          <DataTable
            columns={columns}
            data={rows}
            getRowId={(r) => r.id}
            onRowClick={(r) =>
              r.investigationId && router.push(`/investigations/${r.investigationId}`)
            }
          />
        )}
      </QueryBoundary>
    </div>
  );
}
