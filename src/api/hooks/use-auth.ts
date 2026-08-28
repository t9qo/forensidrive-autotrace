"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authService } from "../services";
import { authToken } from "../auth-token";
import { isMock, REQUIRE_AUTH } from "../data-source";

/**
 * Bearer-session auth when explicitly enabled. AutoTrace's current published
 * endpoint list has no login route, so live mode does not require auth unless
 * NEXT_PUBLIC_REQUIRE_AUTH=true.
 */
export function useAuthStatus() {
  const authRequired = REQUIRE_AUTH && !isMock();
  const [authenticated, setAuthenticated] = useState(() => !authRequired || authToken.isAuthenticated());

  useEffect(() => {
    if (!authRequired) {
      setAuthenticated(true);
      return;
    }
    setAuthenticated(authToken.isAuthenticated());
    const unsub = authToken.subscribe(() => setAuthenticated(authToken.isAuthenticated()));
    const onExpired = () => setAuthenticated(false);
    window.addEventListener("forensidrive:auth-expired", onExpired);
    return () => {
      unsub();
      window.removeEventListener("forensidrive:auth-expired", onExpired);
    };
  }, [authRequired]);

  return { authenticated, isMock: isMock(), authRequired };
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string; tenantId?: string }) =>
      authService.login(input.email, input.password, input.tenantId),
    onSuccess: (res) => {
      authToken.set(res.token, res.expiresAt);
      qc.clear();
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useCallback(async () => {
    try {
      if (!isMock()) await authService.logout();
    } finally {
      authToken.clear();
      qc.clear();
    }
  }, [qc]);
}
