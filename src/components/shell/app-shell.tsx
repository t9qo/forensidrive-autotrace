"use client";

import * as React from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { SiteHeader } from "./site-header";
import { CaseContextBar } from "./case-context-bar";
import { AuthGate } from "./auth-gate";

/**
 * The authenticated application frame: collapsible rail + sticky header +
 * optional case-context bar + scrollable content well.
 *
 * Layout is direction-agnostic (logical properties + DOM order), so the same
 * component serves the Arabic RTL default and the English LTR toggle.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <SiteHeader />
        <CaseContextBar />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8">
            <AuthGate>{children}</AuthGate>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
