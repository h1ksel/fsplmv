import type { Metadata } from "next";
import type { ReactNode } from "react";
import AuthGate from "@/components/admin/AuthGate";

export const metadata: Metadata = {
  title: "Панель організатора",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="container page">
      <AuthGate>{children}</AuthGate>
    </div>
  );
}
