"use client";

import { useRouter } from "next/navigation";
import { useEvidenceList } from "@/api/hooks";
import { PageHeader } from "@/components/primitives/page-header";
import { DataToolbar } from "@/components/primitives/data-toolbar";
import { DataTable, TablePagination } from "@/components/primitives/data-table";
import { Select } from "@/components/ui/select";
import { evidenceColumns } from "@/components/domain";
import { useTableQuery } from "@/lib/hooks/use-table-query";
import { useI18n } from "@/lib/i18n/provider";

export default function EvidencePage() {
  const { locale } = useI18n();
  const router = useRouter();
  const tq = useTableQuery({ sort: "acquiredAt", order: "desc" });
  const query = useEvidenceList(tq.params);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="الأدلة الرقمية"
        description="سجل الأدلة الجنائية: البصمات، حالة السلامة، وسلسلة الحيازة."
      />

      <DataToolbar
        search={tq.q}
        onSearchChange={tq.setSearch}
        searchPlaceholder="بحث بالمعرّف أو اسم الملف أو SHA-256…"
        hasActiveFilters={tq.hasActiveFilters}
        onClearFilters={tq.clearFilters}
        resultCount={query.data?.total}
      >
        <Select
          aria-label="المصدر"
          placeholder="كل المصادر"
          value={tq.filters.source?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("source", v ? [v] : [])}
          options={[
            { value: "device_extraction", label: "استخراج جهاز" },
            { value: "cctv", label: "كاميرات مراقبة" },
            { value: "dashcam", label: "كاميرا مركبة" },
            { value: "telematics", label: "بيانات تتبّع" },
            { value: "document_upload", label: "مستند مرفوع" },
            { value: "network_capture", label: "التقاط شبكة" },
            { value: "mobile_forensics", label: "أدلة الهواتف" },
            { value: "external_partner", label: "جهة خارجية" },
            { value: "field_photo", label: "معاينة ميدانية" },
          ]}
          className="w-[11rem]"
        />
        <Select
          aria-label="حالة السلامة"
          placeholder="كل الحالات"
          value={tq.filters.integrityStatus?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("integrityStatus", v ? [v] : [])}
          options={[
            { value: "verified", label: "تم التحقق" },
            { value: "unverified", label: "غير مُتحقَّق" },
            { value: "failed", label: "فشل التحقق" },
            { value: "pending", label: "قيد الحساب" },
          ]}
          className="w-[10rem]"
        />
      </DataToolbar>

      <DataTable
        columns={evidenceColumns(locale)}
        data={query.data?.items}
        isLoading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        getRowId={(r) => r.id}
        sort={tq.sort}
        order={tq.order}
        onSort={tq.setSort}
        onRowClick={(r) => router.push(`/evidence/${r.id}`)}
        emptyTitle="لا توجد أدلة مطابقة"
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
