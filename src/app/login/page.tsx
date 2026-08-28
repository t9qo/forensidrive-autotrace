"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AtSign, Building2, LockKeyhole, ShieldHalf } from "lucide-react";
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
    if (authenticated) router.replace("/dashboard");
  }, [authRequired, authenticated, router]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!authRequired) {
      toast.success("تم تسجيل الدخول");
      router.replace("/dashboard");
      return;
    }

    login
      .mutateAsync({ email, password, tenantId: tenantId || undefined })
      .then(() => {
        toast.success("تم تسجيل الدخول");
        router.replace("/dashboard");
      })
      .catch((err) => toast.error("تعذّر تسجيل الدخول", err?.message));
  };

  return (
    <main className="flex min-h-svh items-center justify-center bg-[#212121] px-4 py-10 text-zinc-100">
      <section className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center border-2 border-white bg-zinc-950 text-white shadow-[6px_6px_0_#eab308]">
            <ShieldHalf className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-black uppercase tracking-normal text-white">ForensiDrive</h1>
            <p className="mt-1 text-xs font-bold uppercase tracking-wider text-zinc-400">Secure operator access</p>
          </div>
        </div>

        <form onSubmit={submit} className="mx-auto flex max-w-sm flex-col gap-6 font-sans" dir="ltr">
          <div className="group relative">
            <label
              htmlFor="email"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-400"
            >
              Identity
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-white">
                <AtSign className="size-5" aria-hidden="true" />
              </div>
              <input
                id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
                className="block h-13 w-full border-2 border-white bg-zinc-950 py-3.5 pl-10 pr-3 text-sm font-bold text-white shadow-[6px_6px_0_#3f3f46] outline-none transition-all placeholder:text-zinc-500 focus:translate-x-1 focus:translate-y-1 focus:shadow-[2px_2px_0_#eab308]"
                placeholder="name@example.com"
              />
            </div>
          </div>

          <div className="group relative">
            <label
              htmlFor="password"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-400"
            >
              Access Key
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-white">
                <LockKeyhole className="size-5" aria-hidden="true" />
              </div>
              <input
                id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
                className="block h-13 w-full border-2 border-white bg-zinc-950 py-3.5 pl-10 pr-3 text-sm font-bold text-white shadow-[6px_6px_0_#3f3f46] outline-none transition-all placeholder:text-zinc-500 focus:translate-x-1 focus:translate-y-1 focus:shadow-[2px_2px_0_#eab308]"
                placeholder="••••••••"
              />
            </div>
          </div>

          {authRequired ? (
            <div className="group relative">
              <label
                htmlFor="tenantId"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-400"
              >
                Tenant ID
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-white">
                  <Building2 className="size-5" aria-hidden="true" />
                </div>
                <input
                  id="tenantId"
                  value={tenantId}
                  onChange={(e) => setTenantId(e.target.value)}
                  className="block h-13 w-full border-2 border-white bg-zinc-950 py-3.5 pl-10 pr-3 text-sm font-bold text-white shadow-[6px_6px_0_#3f3f46] outline-none transition-all placeholder:text-zinc-500 focus:translate-x-1 focus:translate-y-1 focus:shadow-[2px_2px_0_#eab308]"
                  placeholder="Optional"
                />
              </div>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={login.isPending}
            className="mt-2 h-13 border-2 border-white bg-zinc-950 px-5 text-sm font-black uppercase tracking-normal text-white shadow-[6px_6px_0_#eab308] transition-all hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#eab308] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#212121] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {login.isPending ? "Verifying..." : "Enter System"}
          </button>
        </form>
      </section>
    </main>
  );
}
