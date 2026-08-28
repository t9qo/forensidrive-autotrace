"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldHalf } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuLabel,
  useSidebar,
} from "@/components/ui/sidebar";
import { NAV_SECTIONS } from "@/lib/constants/navigation";
import { useNavCounts } from "@/api/hooks";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

/** 1 · 9 · 99 · 99+ — never wider than three glyphs. */
function badgeText(count: number): string {
  return count > 99 ? "99+" : String(count);
}

export function AppSidebar() {
  const pathname = usePathname();
  const { locale, t } = useI18n();
  const { state } = useSidebar();
  const { data: counts } = useNavCounts();
  const collapsed = state === "collapsed";

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border">
        <Link
          href="/dashboard"
          className={cn(
            "flex items-center gap-2.5 rounded-md px-2 py-1.5 outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            collapsed && "md:justify-center md:gap-0 md:px-0",
          )}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ShieldHalf className="size-[18px]" />
          </span>
          <span
            className={cn(
              "flex min-w-0 flex-col",
              collapsed && "md:hidden",
            )}
          >
            <span className="truncate text-sm font-semibold leading-tight tracking-tight text-sidebar-foreground">
              {t("nav.appName")}
            </span>
            <span className="truncate text-2xs leading-tight text-muted-foreground">
              منصة التحقيق الجنائي
            </span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {NAV_SECTIONS.map((section) => (
          <SidebarGroup key={section.key}>
            <SidebarGroupLabel>
              {locale === "ar" ? section.labelAr : section.labelEn}
            </SidebarGroupLabel>
            <SidebarMenu>
              {section.items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const rawCount = item.badgeKey ? counts?.[item.badgeKey] : undefined;
                const count = typeof rawCount === "number" && rawCount > 0 ? rawCount : undefined;
                const label = locale === "ar" ? item.labelAr : item.labelEn;
                return (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.labelAr}>
                      <Link href={item.href} aria-current={active ? "page" : undefined}>
                        <item.icon aria-hidden />
                        <SidebarMenuLabel>{label}</SidebarMenuLabel>
                        {count !== undefined && (
                          <SidebarMenuBadge
                            aria-label={`${label}: ${count} بحاجة إلى انتباه`}
                          >
                            {badgeText(count)}
                          </SidebarMenuBadge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <p
          className={cn(
            "px-2 py-1 text-2xs text-muted-foreground",
            collapsed && "md:hidden",
          )}
        >
          الإصدار 0.1.0 · بيئة التطوير
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
