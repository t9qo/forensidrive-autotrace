import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProviders } from "@/providers";
import { DEFAULT_LOCALE, directionOf } from "@/lib/i18n/config";

export const metadata: Metadata = {
  title: {
    default: "ForensiDrive — منصة التحقيق الجنائي للمركبات وكشف احتيال التأمين",
    template: "%s · ForensiDrive",
  },
  description:
    "منصة مؤسسية للتحقيق في حوادث المركبات، الأدلة الرقمية، وكشف احتيال التأمين مع تكامل تنبيهات Wazuh.",
  applicationName: "ForensiDrive",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1420" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={DEFAULT_LOCALE} dir={directionOf(DEFAULT_LOCALE)} suppressHydrationWarning>
      <body className="min-h-svh bg-background text-foreground antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
