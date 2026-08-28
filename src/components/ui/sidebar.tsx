"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Sheet, SheetContent } from "./sheet";
import { useUiStore } from "@/stores/ui";

/* ---------------------------------------------------------------------------
 * Sidebar shell — inspired by shadcn/ui `sidebar` + TailAdmin's rail.
 *
 * Simplifications vs. shadcn: single collapsible mode ("icon"), sits at the
 * inline-start edge of the RTL flex row by DOM order (no physical left/right),
 * mobile renders as a Sheet. Persisted collapse state lives in the UI store.
 * ------------------------------------------------------------------------- */

const MOBILE_BREAKPOINT = 768;

interface SidebarContextValue {
  open: boolean;
  setOpen: (v: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (v: boolean) => void;
  isMobile: boolean;
  state: "expanded" | "collapsed";
  toggleSidebar: () => void;
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used within <SidebarProvider>");
  return ctx;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState(false);
  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => setIsMobile(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isMobile;
}

export function SidebarProvider({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const isMobile = useIsMobile();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const setCollapsed = useUiStore((s) => s.setSidebarCollapsed);
  const [openMobile, setOpenMobile] = React.useState(false);

  const open = !collapsed;
  const setOpen = React.useCallback((v: boolean) => setCollapsed(!v), [setCollapsed]);
  const toggleSidebar = React.useCallback(() => {
    if (isMobile) setOpenMobile((v) => !v);
    else setCollapsed(!collapsed);
  }, [isMobile, collapsed, setCollapsed]);

  const value = React.useMemo<SidebarContextValue>(
    () => ({
      open,
      setOpen,
      openMobile,
      setOpenMobile,
      isMobile,
      state: open ? "expanded" : "collapsed",
      toggleSidebar,
    }),
    [open, setOpen, openMobile, isMobile, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={value}>
      <div
        data-sidebar-state={value.state}
        className={cn(
          "flex min-h-svh w-full",
          "[--sidebar-w:var(--spacing-sidebar)] [--sidebar-w-icon:var(--spacing-sidebar-icon)]",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

export function Sidebar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { isMobile, openMobile, setOpenMobile, state } = useSidebar();

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent
          side="right"
          hideClose
          className="w-[var(--sidebar-w)] max-w-[85vw] bg-sidebar p-0 text-sidebar-foreground"
        >
          {children}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      data-state={state}
      className={cn(
        "sticky top-0 hidden h-svh shrink-0 border-e border-sidebar-border bg-sidebar text-sidebar-foreground md:flex md:flex-col",
        "transition-[width] duration-200 ease-linear",
        "w-[var(--sidebar-w)] data-[state=collapsed]:w-[var(--sidebar-w-icon)]",
        className,
      )}
    >
      {children}
    </aside>
  );
}

export function SidebarInset({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-1 flex-col bg-background", className)}>{children}</div>
  );
}

export function SidebarHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-2 p-2", className)} {...props} />;
}

export function SidebarContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden p-2 scrollbar-thin",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1 border-t border-sidebar-border p-2", className)} {...props} />;
}

export function SidebarGroup({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col pt-4 first:pt-1.5", className)} {...props} />
  );
}

export function SidebarGroupLabel({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const { state } = useSidebar();
  return (
    <div
      className={cn(
        "flex h-6 items-center px-2 text-2xs font-semibold uppercase tracking-wide text-muted-foreground/70",
        "transition-opacity duration-150",
        state === "collapsed" && "md:pointer-events-none md:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarMenu({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) {
  return <ul className={cn("flex flex-col gap-0.5 pt-0.5", className)} {...props} />;
}

export function SidebarMenuItem({ className, ...props }: React.HTMLAttributes<HTMLLIElement>) {
  return <li className={cn("relative", className)} {...props} />;
}

interface SidebarMenuButtonProps extends React.ComponentProps<"button"> {
  isActive?: boolean;
  asChild?: boolean;
  tooltip?: string;
}

export const SidebarMenuButton = React.forwardRef<HTMLButtonElement, SidebarMenuButtonProps>(
  ({ className, isActive, asChild, tooltip, children, ...props }, ref) => {
    const { state } = useSidebar();
    const Comp: React.ElementType = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref as never}
        data-active={isActive || undefined}
        title={state === "collapsed" ? tooltip : undefined}
        className={cn(
          // Stable row: icon + label(flex-1) + badge. Every row identical height/padding.
          "group/menu-btn relative flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-sm outline-none transition-colors",
          "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          "focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          "data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground",
          // Active indicator (blue bar on the inline-start edge) as a pseudo-element,
          // so `asChild` keeps a single Slot child.
          "before:pointer-events-none before:absolute before:inset-y-1.5 before:start-0 before:w-[3px] before:rounded-full before:bg-sidebar-primary before:opacity-0 before:transition-opacity",
          "data-[active=true]:before:opacity-100",
          "[&>svg]:size-4 [&>svg]:shrink-0",
          state === "collapsed" && "md:justify-center md:gap-0 md:px-0",
          className,
        )}
        {...props}
      >
        {children}
      </Comp>
    );
  },
);
SidebarMenuButton.displayName = "SidebarMenuButton";

export function SidebarMenuLabel({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  const { state } = useSidebar();
  return (
    <span
      className={cn(
        "min-w-0 flex-1 truncate text-start",
        state === "collapsed" && "md:hidden",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarMenuBadge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  const { state } = useSidebar();
  return (
    <span
      className={cn(
        // Circular pill: min 18px, digits centred, never overlaps the label (shrink-0
        // + the label owns the flexible space). Grows with 2–3 chars, not the row.
        "inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-danger px-1 text-[0.625rem] font-semibold leading-none tabular-nums text-danger-foreground ring-1 ring-sidebar",
        // Collapsed rail: shrink to a dot on the icon's top corner (number hidden).
        state === "collapsed" &&
          "md:pointer-events-none md:absolute md:end-3.5 md:top-1.5 md:size-2 md:min-w-0 md:overflow-hidden md:p-0 md:text-transparent md:ring-2",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarTrigger({ className }: { className?: string }) {
  const { toggleSidebar } = useSidebar();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={toggleSidebar}
      className={className}
      aria-label="تبديل الشريط الجانبي"
    >
      <PanelLeft className="size-4 rtl:rotate-180" />
    </Button>
  );
}
