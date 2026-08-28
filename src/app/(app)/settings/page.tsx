"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { PageHeader } from "@/components/primitives/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { useUiStore, type Density, type ThemePreference } from "@/stores/ui";
import { useI18n } from "@/lib/i18n/provider";
import { LOCALES, LOCALE_LABEL } from "@/lib/i18n/config";
import { DATA_SOURCE, API_BASE_URL } from "@/api/data-source";
import { useAuthStatus, useCurrentUser } from "@/api/hooks";

function OptionRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon?: typeof Sun }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm">{label}</span>
      <div className="flex gap-1">
        {options.map((o) => (
          <Button
            key={o.value}
            size="sm"
            variant={o.value === value ? "default" : "outline"}
            onClick={() => onChange(o.value)}
          >
            {o.icon && <o.icon className="size-3.5" />}
            {o.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { locale, setLocale } = useI18n();
  const ui = useUiStore();
  const auth = useAuthStatus();
  const me = useCurrentUser();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="الإعدادات" description="تفضيلات الحساب، العرض، ومصدر البيانات." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">الحساب</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">الاسم</span>
            <span>{me.data?.name ?? "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">البريد</span>
            {me.data?.email ? (
              <TechnicalValue value={me.data.email} kind="email" copyable={false} />
            ) : (
              "—"
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">العرض</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <OptionRow<ThemePreference>
            label="السمة"
            value={ui.theme}
            onChange={ui.setTheme}
            options={[
              { value: "light", label: "فاتح", icon: Sun },
              { value: "dark", label: "داكن", icon: Moon },
              { value: "system", label: "النظام", icon: Monitor },
            ]}
          />
          <OptionRow<Density>
            label="كثافة العرض"
            value={ui.density}
            onChange={ui.setDensity}
            options={[
              { value: "comfortable", label: "مريحة" },
              { value: "compact", label: "مضغوطة" },
            ]}
          />
          <OptionRow
            label="اللغة والاتجاه"
            value={locale}
            onChange={(v) => {
              setLocale(v);
              ui.setLocale(v);
            }}
            options={LOCALES.map((l) => ({ value: l, label: LOCALE_LABEL[l] }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">مصدر البيانات والتكامل</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">المصدر الحالي</span>
            <Badge variant={DATA_SOURCE === "live" ? "success" : "warning"}>
              {DATA_SOURCE === "live" ? "الواجهة الخلفية (live)" : "محاكاة (mock)"}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">عنوان الـ API</span>
            <TechnicalValue value={API_BASE_URL} kind="url" copyable />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">حالة الجلسة</span>
            <Badge variant={auth.authenticated ? "success" : "muted"}>
              {auth.isMock ? "غير مطلوبة في وضع المحاكاة" : auth.authenticated ? "مُصادَق عليها" : "غير مُصادَق"}
            </Badge>
          </div>
          <p className="rounded-sm bg-muted/50 p-2 text-2xs text-muted-foreground">
            يُضبط المصدر عبر <span className="technical-value">NEXT_PUBLIC_DATA_SOURCE</span> ثم إعادة
            تشغيل التطبيق. لا يتطلب أي تغيير في المكوّنات.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
