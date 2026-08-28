"use client";

import { useRouter } from "next/navigation";
import { useClaims } from "@/api/hooks";
import { PageHeader } from "@/components/primitives/page-header";
import { DataToolbar } from "@/components/primitives/data-toolbar";
import { DataTable, TablePagination } from "@/components/primitives/data-table";
import { Select } from "@/components/ui/select";
import { claimColumns } from "@/components/domain";
import { useTableQuery } from "@/lib/hooks/use-table-query";
import { useI18n } from "@/lib/i18n/provider";

export default function ClaimsPage() {
  const { locale } = useI18n();
  const router = useRouter();
  const tq = useTableQuery({ sort: "incidentDate", order: "desc" });
  const query = useClaims(tq.params);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="مطالبات التأمين"
        description="قائمة عمل المطالبات مع درجة مخاطر الاحتيال، الحالة، والمحقق المُسند."
      />

      <DataToolbar
        search={tq.q}
        onSearchChange={tq.setSearch}
        searchPlaceholder="بحث بالمعرّف أو حامل الوثيقة أو اللوحة…"
        hasActiveFilters={tq.hasActiveFilters}
        onClearFilters={tq.clearFilters}
        resultCount={query.data?.total}
      >
        <Select
          aria-label="الحالة"
          placeholder="كل الحالات"
          value={tq.filters.status?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("status", v ? [v] : [])}
          options={[
            { value: "submitted", label: "مُقدَّمة" },
            { value: "under_review", label: "قيد المراجعة" },
            { value: "investigating", label: "قيد التحقيق" },
            { value: "approved", label: "معتمدة" },
            { value: "rejected", label: "مرفوضة" },
            { value: "paid", label: "مدفوعة" },
            { value: "withdrawn", label: "مسحوبة" },
          ]}
          className="w-[10rem]"
        />
        <Select
          aria-label="نطاق المخاطر"
          placeholder="كل النطاقات"
          value={tq.filters.riskBand?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("riskBand", v ? [v] : [])}
          options={[
            { value: "critical", label: "حرِجة" },
            { value: "high", label: "مرتفعة" },
            { value: "medium", label: "متوسطة" },
            { value: "low", label: "منخفضة" },
          ]}
          className="w-[10rem]"
        />
      </DataToolbar>

      <DataTable
        columns={claimColumns(locale)}
        data={query.data?.items}
        isLoading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        getRowId={(r) => r.id}
        sort={tq.sort}
        order={tq.order}
        onSort={tq.setSort}
        onRowClick={(r) => router.push(`/claims/${r.id}`)}
        emptyTitle="لا توجد مطالبات مطابقة"
      />

      {query.data && (
        <TablePagination
          page={query.data.page}
          pageSize={query.data.pageSize}
          total={query.data.total}
          totalPages={query.data.totalPages}
          onPageChange={tq.setPage}
          onPageSizeChange={tq.setPageSize}
        />
      )}
    </div>
  );
}
