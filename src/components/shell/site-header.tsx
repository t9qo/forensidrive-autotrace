"use client";

import { Bell, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Breadcrumbs } from "./breadcrumbs";
import { ThemeToggle } from "./theme-toggle";
import { LocaleToggle } from "./locale-toggle";
import { UserMenu } from "./user-menu";
import { useI18n } from "@/lib/i18n/provider";
import { useHealth } from "@/api/hooks";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const { t } = useI18n();
  const health = useHealth();
  const healthy = health.data?.status.toLowerCase() === "ok" || health.data?.status.toLowerCase() === "healthy";

  return (
    <header className="sticky top-0 z-30 flex h-[var(--spacing-shell-header)] shrink-0 items-center gap-2 border-b border-border bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <SidebarTrigger />
      <Separator orientation="vertical" className="mx-1 h-5" />
      <Breadcrumbs />

      <div className="relative mx-auto hidden w-full max-w-sm lg:block">
        <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder={t("nav.globalSearch")}
          className="h-8 bg-surface-sunken ps-8 text-xs"
        />
      </div>

      <div className="ms-auto flex items-center gap-0.5">
        <span
          className={cn(
            "mx-1 size-2 rounded-full",
            health.isPending ? "bg-muted-foreground/50" : healthy ? "bg-success" : "bg-danger",
          )}
          title={health.isError ? health.error.message : `AutoTrace API: ${health.data?.status ?? "checking"}`}
        />
        <LocaleToggle />
        <ThemeToggle />
        <Button variant="ghost" size="icon-sm" aria-label={t("nav.notifications")} className="relative">
          <Bell className="size-4" />
          <span className="absolute end-1.5 top-1.5 size-1.5 rounded-full bg-danger" />
        </Button>
        <Separator orientation="vertical" className="mx-1 h-5" />
        <UserMenu />
      </div>
    </header>
  );
}
