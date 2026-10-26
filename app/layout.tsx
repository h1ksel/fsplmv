import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import AuthReturn from "@/components/AuthReturn";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F5F5F4" };

export const metadata: Metadata = {
  title: { default: "ФСПЛМВ — шкільні турніри", template: "%s — ФСПЛМВ" },
  description: "Розклад, турнірні сітки та результати шкільних змагань в одному місці.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uk">
      <body>
        <a href="#content" className="skip-link">Перейти до вмісту</a>
        <AuthReturn />
        <SiteHeader />
        <main id="content" className="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
