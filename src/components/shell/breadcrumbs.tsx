"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { findNavItemByPath, NAV_ITEMS } from "@/lib/constants/navigation";
import { useI18n } from "@/lib/i18n/provider";

/**
 * Lightweight breadcrumb derived from the pathname + nav registry.
 * Detail segments (ids) render as an LTR technical value.
 */
export function Breadcrumbs() {
  const pathname = usePathname();
  const { locale } = useI18n();

  const segments = pathname.split("/").filter(Boolean);
  const rootItem = findNavItemByPath(pathname) ?? NAV_ITEMS[0]!;
  const rootLabel = locale === "ar" ? rootItem.labelAr : rootItem.labelEn;

  const detail = segments.length > 1 ? segments[segments.length - 1] : null;

  return (
    <nav aria-label="مسار التنقل" className="flex items-center gap-1.5 text-sm">
      <Link href={rootItem.href} className="font-medium text-foreground hover:text-primary">
        {rootLabel}
      </Link>
      {detail && (
        <>
          <ChevronLeft className="size-3.5 text-muted-foreground rtl:rotate-180" />
          <span className="technical-value text-muted-foreground">{detail}</span>
        </>
      )}
    </nav>
  );
}
