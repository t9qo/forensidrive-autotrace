"use client";

import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { LOCALES, LOCALE_LABEL } from "@/lib/i18n/config";
import { useUiStore } from "@/stores/ui";

/**
 * Switches locale + document direction. Arabic is the default; English is a
 * convenience for mixed teams. Both directions are first-class (see the RTL
 * strategy in docs/design-system.md).
 */
export function LocaleToggle() {
  const { locale, setLocale } = useI18n();
  const setStoreLocale = useUiStore((s) => s.setLocale);

  function toggle() {
    const next = LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length]!;
    setLocale(next);
    setStoreLocale(next);
  }

  return (
    <Button variant="ghost" size="sm" onClick={toggle} className="gap-1.5">
      <Languages className="size-4" />
      <span className="text-xs">{LOCALE_LABEL[locale]}</span>
    </Button>
  );
}
