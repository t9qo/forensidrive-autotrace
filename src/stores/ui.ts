"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Locale } from "@/lib/i18n/config";

export type ThemePreference = "light" | "dark" | "system";
export type Density = "comfortable" | "compact";

interface UiState {
  theme: ThemePreference;
  density: Density;
  locale: Locale;
  sidebarCollapsed: boolean;
  setTheme: (t: ThemePreference) => void;
  setDensity: (d: Density) => void;
  setLocale: (l: Locale) => void;
  setSidebarCollapsed: (v: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: "system",
      density: "comfortable",
      locale: "ar",
      sidebarCollapsed: false,
      setTheme: (theme) => set({ theme }),
      setDensity: (density) => set({ density }),
      setLocale: (locale) => set({ locale }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
    }),
    { name: "forensidrive.ui" },
  ),
);
