"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldHalf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useLogin, useAuthStatus } from "@/api/hooks";
import { toast } from "@/stores/toast";

export default function LoginPage() {
  const router = useRouter();
  const login = useLogin();
  const { authRequired, authenticated } = useAuthStatus();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [tenantId, setTenantId] = React.useState("");

  React.useEffect(() => {
    if (!authRequired || authenticated) router.replace("/dashboard");
  }, [authRequired, authenticated, router]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    login
      .mutateAsync({ email, password, tenantId: tenantId || undefined })
      .then(() => {
        toast.success("تم تسجيل الدخول");
        router.replace("/dashboard");
      })
      .catch((err) => toast.error("تعذّر تسجيل الدخول", err?.message));
  };

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="mb-5 flex flex-col items-center gap-2 text-center">
          <span className="flex size-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldHalf className="size-5" />
          </span>
          <h1 className="text-lg font-semibold">ForensiDrive</h1>
          <p className="text-2xs text-muted-foreground">منصة التحقيق الجنائي للمركبات وكشف احتيال التأمين</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Field label="البريد الإلكتروني">
            <Input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              dir="ltr"
            />
          </Field>
          <Field label="كلمة المرور">
            <Input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Field>
          <Field label="معرّف المستأجر (اختياري)" hint="مطلوب فقط إذا كان البريد مرتبطاً بأكثر من مستأجر">
            <Input value={tenantId} onChange={(e) => setTenantId(e.target.value)} dir="ltr" />
          </Field>
          <Button type="submit" disabled={login.isPending} className="mt-1">
            تسجيل الدخول
          </Button>
        </form>
      </Card>
    </div>
  );
}
