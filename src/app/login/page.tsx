"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuthStatus, useLogin } from "@/api/hooks";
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
  }, [authenticated, router]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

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
      .catch((error) => toast.error("تعذّر تسجيل الدخول", error?.message));
  };

  return (
    <main className="dark flex min-h-svh items-center justify-center bg-[#212121] px-4 py-10">
      {/* From Uiverse.io by Yaseen549 */}
      <form onSubmit={submit} className="mx-auto flex max-w-sm flex-col gap-6 font-sans" dir="ltr">
        <div className="group relative">
          <label
            htmlFor="email"
            className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
          >
            Identity
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <svg
                className="h-5 w-5 text-zinc-900 dark:text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"
                />
              </svg>
            </div>
            <input
              type="email"
              id="email"
              className="uiverse-login-input block w-full border-2 border-zinc-900 bg-white p-3.5 pl-10 text-sm font-medium text-zinc-900 transition-colors duration-200 ease-in-out focus:border-blue-600 focus:outline-none focus:ring-0 dark:border-zinc-100 dark:bg-zinc-900 dark:text-white dark:focus:border-yellow-400"
              placeholder="name@example.com"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <div className="absolute left-0 top-0 -z-10 h-full w-full translate-x-1.5 translate-y-1.5 border-2 border-transparent bg-zinc-200 transition-transform group-focus-within:translate-x-2.5 group-focus-within:translate-y-2.5 dark:bg-zinc-700" />
          </div>
        </div>

        <div className="group relative">
          <label
            htmlFor="password"
            className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
          >
            Access Key
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <svg
                className="h-5 w-5 text-zinc-900 dark:text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <input
              type="password"
              id="password"
              className="uiverse-login-input block w-full border-2 border-zinc-900 bg-white p-3.5 pl-10 text-sm font-medium text-zinc-900 transition-colors duration-200 ease-in-out focus:border-blue-600 focus:outline-none focus:ring-0 dark:border-zinc-100 dark:bg-zinc-900 dark:text-white dark:focus:border-yellow-400"
              placeholder="••••••••"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <div className="absolute left-0 top-0 -z-10 h-full w-full translate-x-1.5 translate-y-1.5 border-2 border-transparent bg-zinc-200 transition-transform group-focus-within:translate-x-2.5 group-focus-within:translate-y-2.5 dark:bg-zinc-700" />
          </div>
        </div>

        {authRequired ? (
          <div className="group relative">
            <label
              htmlFor="tenantId"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
            >
              Tenant ID
            </label>
            <div className="relative">
              <input
                type="text"
                id="tenantId"
                className="uiverse-login-input block w-full border-2 border-zinc-900 bg-white p-3.5 text-sm font-medium text-zinc-900 transition-colors duration-200 ease-in-out focus:border-blue-600 focus:outline-none focus:ring-0 dark:border-zinc-100 dark:bg-zinc-900 dark:text-white dark:focus:border-yellow-400"
                placeholder="Optional"
                value={tenantId}
                onChange={(event) => setTenantId(event.target.value)}
              />
              <div className="absolute left-0 top-0 -z-10 h-full w-full translate-x-1.5 translate-y-1.5 border-2 border-transparent bg-zinc-200 transition-transform group-focus-within:translate-x-2.5 group-focus-within:translate-y-2.5 dark:bg-zinc-700" />
            </div>
          </div>
        ) : null}

        <button type="submit" disabled={login.isPending} className="group relative mt-2 inline-block w-full">
          <span className="absolute left-0 top-0 h-full w-full translate-x-1.5 translate-y-1.5 transform border-2 border-zinc-900 bg-blue-600 transition-all duration-200 ease-out group-hover:translate-x-0 group-hover:translate-y-0 dark:border-white dark:bg-yellow-400" />
          <span className="relative block w-full border-2 border-zinc-900 bg-white px-5 py-3.5 text-sm font-bold uppercase tracking-widest text-zinc-900 dark:border-white dark:bg-zinc-900 dark:text-white">
            {login.isPending ? "Verifying..." : "Enter System"}
          </span>
        </button>
      </form>
    </main>
  );
}
