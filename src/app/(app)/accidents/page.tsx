"use client";

import { useAccidents } from "@/api/hooks";
import { PageHeader } from "@/components/primitives/page-header";
import { DataToolbar } from "@/components/primitives/data-toolbar";
import { DataTable, TablePagination } from "@/components/primitives/data-table";
import { Select } from "@/components/ui/select";
import { SeverityFilter } from "@/components/primitives/facet-filter";
import { accidentColumns } from "@/components/domain";
import { useTableQuery } from "@/lib/hooks/use-table-query";
import { useI18n } from "@/lib/i18n/provider";

export default function AccidentsPage() {
  const { locale } = useI18n();
  const tq = useTableQuery({ sort: "occurredAt", order: "desc" });
  const query = useAccidents(tq.params);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="الحوادث"
        description="حوادث المركبات المُبلّغ عنها وحالة التحقق منها ومطابقتها مع بيانات التتبّع."
      />

      <DataToolbar
        search={tq.q}
        onSearchChange={tq.setSearch}
        searchPlaceholder="بحث بالمرجع…"
        hasActiveFilters={tq.hasActiveFilters}
        onClearFilters={tq.clearFilters}
        resultCount={query.data?.total}
      >
        <SeverityFilter active={tq.filters.severity ?? []} onToggle={tq.toggleFilter} />
        <Select
          aria-label="النوع"
          placeholder="كل الأنواع"
          value={tq.filters.type?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("type", v ? [v] : [])}
          options={[
            { value: "collision", label: "تصادم" },
            { value: "single_vehicle", label: "مركبة واحدة" },
            { value: "theft", label: "سرقة" },
            { value: "fire", label: "حريق" },
            { value: "flood", label: "غرق" },
            { value: "vandalism", label: "تخريب" },
            { value: "hail", label: "بَرَد" },
            { value: "rollover", label: "انقلاب" },
            { value: "other", label: "أخرى" },
          ]}
          className="w-[10rem]"
        />
        <Select
          aria-label="الحالة"
          placeholder="كل الحالات"
          value={tq.filters.status?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("status", v ? [v] : [])}
          options={[
            { value: "reported", label: "مُبلَّغ" },
            { value: "verified", label: "تم التحقق" },
            { value: "disputed", label: "متنازَع عليه" },
            { value: "linked_to_claim", label: "مرتبط بمطالبة" },
            { value: "closed", label: "مغلق" },
          ]}
          className="w-[10rem]"
        />
      </DataToolbar>

      <DataTable
        columns={accidentColumns(locale)}
        data={query.data?.items}
        isLoading={query.isPending}
        getRowId={(r) => r.id}
        sort={tq.sort}
        order={tq.order}
        onSort={tq.setSort}
        emptyTitle="لا توجد حوادث مطابقة"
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
