"use client";

import * as React from "react";
import type { User } from "@/domain";
import { useUsers, useAssignUserRole } from "@/api/hooks";
import type { DataColumn } from "@/components/primitives/data-table";
import { PageHeader } from "@/components/primitives/page-header";
import { DataToolbar } from "@/components/primitives/data-toolbar";
import { DataTable } from "@/components/primitives/data-table";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/label";
import { userColumns } from "@/components/domain";
import { useTableQuery } from "@/lib/hooks/use-table-query";
import { useI18n } from "@/lib/i18n/provider";
import { toast } from "@/stores/toast";

const WIRE_ROLES = [
  { value: "ADMIN", label: "مدير النظام" },
  { value: "INVESTIGATION_MANAGER", label: "مدير التحقيقات" },
  { value: "FORENSIC_ANALYST", label: "محلل أدلة رقمية" },
  { value: "FRAUD_ANALYST", label: "محلل احتيال" },
  { value: "SOC_ANALYST", label: "محلل عمليات أمنية" },
  { value: "VIEWER", label: "مُطّلع" },
];

const RBAC_ROWS: { permission: string; grants: string }[] = [
  { permission: "قراءة المطالبات", grants: "الكل ضمن النطاق" },
  { permission: "إسناد المطالبات", grants: "مدير النظام · مدير التحقيقات" },
  { permission: "إنشاء تحقيق", grants: "مدير النظام · مدير التحقيقات · محلل احتيال" },
  { permission: "انتقالات حالة التحقيق", grants: "المالك/العضو · مدير التحقيقات" },
  { permission: "إغلاق التحقيق", grants: "مدير النظام · مدير التحقيقات" },
  { permission: "كتابة الاستنتاجات", grants: "أعضاء القضية (عدا المُطّلع)" },
  { permission: "رفع الأدلة", grants: "المالك/العضو · محلل عمليات أمنية" },
  { permission: "تنزيل/تصدير الأدلة", grants: "تصريح صريح + التصنيف" },
  { permission: "ربط تنبيه", grants: "أعضاء القضية (عدا المُطّلع)" },
  { permission: "توليد المخاطر", grants: "مدير التحقيقات · محلل احتيال · الأعضاء" },
  { permission: "تجاوز المخاطر", grants: "مدير النظام · مدير التحقيقات · تصريح صريح" },
  { permission: "تشغيل السيناريوهات", grants: "الأعضاء · محلل احتيال · محلل عمليات أمنية" },
  { permission: "توليد التقارير", grants: "المالك · محلل احتيال · مدير التحقيقات" },
  { permission: "إدارة المستخدمين والأدوار", grants: "مدير النظام فقط" },
  { permission: "قراءة سجل التدقيق", grants: "ضمن نطاق القضية / المدير" },
];

export default function UsersPage() {
  const { locale } = useI18n();
  const tq = useTableQuery();
  const query = useUsers(tq.params);
  const assignRole = useAssignUserRole();
  const [target, setTarget] = React.useState<User | null>(null);
  const [role, setRole] = React.useState("");

  const columns: DataColumn<User>[] = [
    ...userColumns(locale),
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            setTarget(row.original);
            setRole("");
          }}
        >
          تغيير الدور
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="المستخدمون والصلاحيات"
        description="أعضاء الفريق، الأدوار، وحالة النشاط — بالإضافة إلى مصفوفة الصلاحيات."
      />

      <DataToolbar
        search={tq.q}
        onSearchChange={tq.setSearch}
        searchPlaceholder="بحث بالاسم أو البريد أو الفريق…"
        hasActiveFilters={tq.hasActiveFilters}
        onClearFilters={tq.clearFilters}
        resultCount={query.data?.total}
      >
        <Select
          aria-label="الدور"
          placeholder="كل الأدوار"
          value={tq.filters.role?.[0] ?? ""}
          onValueChange={(v) => tq.setFilter("role", v ? [v] : [])}
          options={[
            { value: "investigator", label: "محقق" },
            { value: "analyst", label: "محلل" },
            { value: "soc_analyst", label: "محلل عمليات أمنية" },
            { value: "supervisor", label: "مشرف" },
            { value: "admin", label: "مدير النظام" },
            { value: "auditor", label: "مدقق" },
          ]}
          className="w-[10rem]"
        />
      </DataToolbar>

      <DataTable
        columns={columns}
        data={query.data?.items}
        isLoading={query.isPending}
        getRowId={(r) => r.id}
        emptyTitle="لا يوجد مستخدمون مطابقون"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">مصفوفة الصلاحيات</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-2xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 text-start">الصلاحية</th>
                  <th className="py-2 text-start">تُمنح لـ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {RBAC_ROWS.map((r) => (
                  <tr key={r.permission}>
                    <td className="py-2 pe-4 font-medium">{r.permission}</td>
                    <td className="py-2 text-muted-foreground">{r.grants}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-2xs text-muted-foreground">
            دور المستخدم يمنح صلاحيات مرشّحة؛ سياسة المورد (العضوية، الملكية، تصنيف الأدلة،
            الحجز القانوني) يجب أن تُجاز أيضاً. المصدر: <span className="technical-value">docs/rbac-matrix.md</span>
          </p>
        </CardContent>
      </Card>

      <Dialog open={Boolean(target)} onOpenChange={(v) => !v && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تغيير دور المستخدم</DialogTitle>
            <DialogDescription>{target?.name}</DialogDescription>
          </DialogHeader>
          <Field label="الدور الجديد">
            <Select
              value={role}
              onValueChange={setRole}
              placeholder="اختر دوراً"
              options={WIRE_ROLES}
              className="w-full"
            />
          </Field>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTarget(null)}>إلغاء</Button>
            <Button
              disabled={!role || assignRole.isPending}
              onClick={() =>
                assignRole
                  .mutateAsync({ userId: target!.id, role })
                  .then(() => {
                    toast.success("تم تحديث الدور");
                    setTarget(null);
                  })
                  .catch((e) => toast.error("تعذّر تحديث الدور", e?.message))
              }
            >
              حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
