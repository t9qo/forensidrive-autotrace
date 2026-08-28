"use client";

import { useVehicles } from "@/api/hooks";
import { PageHeader } from "@/components/primitives/page-header";
import { DataToolbar } from "@/components/primitives/data-toolbar";
import { DataTable, TablePagination } from "@/components/primitives/data-table";
import { Select } from "@/components/ui/select";
import { vehicleColumns } from "@/components/domain";
import { useTableQuery } from "@/lib/hooks/use-table-query";
import { useI18n } from "@/lib/i18n/provider";

export default function VehiclesPage() {
  const { locale } = useI18n();
  const tq = useTableQuery({ sort: "lastTelemetryAt", order: "desc" });
  const query = useVehicles(tq.params);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="المركبات"
        description="أسطول المركبات المراقَبة عبر أجهزة التتبّع، مع مؤشرات المخاطر وحالة الاتصال."
      />

      <DataToolbar
        search={tq.q}
        onSearchChange={tq.setSearch}
        searchPlaceholder="بحث بـ VIN أو اللوحة أو المالك…"
        hasActiveFilters={tq.hasActiveFilters}
        onClearFilters={tq.clearFilters}
        resultCount={query.data?.total}
      >
        <Select
          aria-label="حالة المراقبة"
          placeholder="كل الحالات"
          value={tq.filters.monitoringStatus?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("monitoringStatus", v ? [v] : [])}
          options={[
            { value: "active", label: "نشط" },
            { value: "inactive", label: "غير نشط" },
            { value: "device_offline", label: "الجهاز غير متصل" },
            { value: "decommissioned", label: "مسحوب" },
          ]}
          className="w-[11rem]"
        />
      </DataToolbar>

      <DataTable
        columns={vehicleColumns(locale)}
        data={query.data?.items}
        isLoading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        getRowId={(r) => r.id}
        sort={tq.sort}
        order={tq.order}
        onSort={tq.setSort}
        emptyTitle="لا توجد مركبات مطابقة"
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
