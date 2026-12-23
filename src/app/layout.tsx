import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { PwaManager } from "@/components/pwa-manager";
import { SyncProvider } from "@/components/sync-provider";
import { I18nProvider } from "@/components/i18n-provider";
import { THEME_SCRIPT } from "@/components/theme-toggle";
import { withBase } from "@/lib/base-path";
import "./globals.css";

const APP_NAME = "upskills";
const APP_DESCRIPTION =
  "Открытый тренажёр для подготовки к собеседованиям Senior Fullstack: 450+ вопросов, код с тестами, event loop, паттерны, system design, диагностика пробелов и English for IT.";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: {
    default: "upskills — подготовка к собеседованию Senior Fullstack",
    template: "%s · upskills",
  },
  description: APP_DESCRIPTION,
  manifest: withBase("/manifest.webmanifest"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
  icons: {
    icon: [
      { url: withBase("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: withBase("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: withBase("/icons/apple-touch-icon.png"), sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: APP_NAME,
    title: "upskills — подготовка к собеседованию Senior Fullstack",
    description: APP_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: "upskills — подготовка к собеседованию Senior Fullstack",
    description: APP_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f0e8" },
    { media: "(prefers-color-scheme: dark)", color: "#0e100d" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <SyncProvider>
          <I18nProvider>
            <AppShell>{children}</AppShell>
            <PwaManager />
          </I18nProvider>
        </SyncProvider>
      </body>
    </html>
  );
}
