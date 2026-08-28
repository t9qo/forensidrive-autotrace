import { AppShell } from "@/components/shell/app-shell";

/**
 * Every authenticated screen is data-driven (mock or live) and reads table
 * state from the URL query string, so the whole group renders dynamically
 * rather than being prerendered.
 */
export const dynamic = "force-dynamic";

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
