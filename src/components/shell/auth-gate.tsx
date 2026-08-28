"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldHalf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStatus } from "@/api/hooks";

/**
 * Blocks the workspace only when NEXT_PUBLIC_REQUIRE_AUTH=true. AutoTrace's
 * current API list does not include a login endpoint, so auth is opt-in.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { authenticated, authRequired } = useAuthStatus();
  const router = useRouter();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  if (!authRequired || authenticated || !mounted) return <>{children}</>;

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span className="flex size-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <ShieldHalf className="size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">مطلوب تسجيل الدخول</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          هذا التطبيق متصل بالواجهة الخلفية (live). سجّل الدخول بجلسة صالحة للمتابعة.
        </p>
      </div>
      <Button onClick={() => router.push("/login")}>تسجيل الدخول</Button>
    </div>
  );
}
