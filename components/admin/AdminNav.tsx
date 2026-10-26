"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Link2, Trophy, Users } from "lucide-react";
import type { ReactNode } from "react";
import type { StaffRole } from "./role";

const items = [
  { href: "/admin", label: "Турніри", icon: Trophy, adminOnly: false, match: (path: string) => path === "/admin" || (path.startsWith("/admin/") && !path.startsWith("/admin/links") && !path.startsWith("/admin/staff")) },
  { href: "/admin/links", label: "Посилання сайту", icon: Link2, adminOnly: true, match: (path: string) => path.startsWith("/admin/links") },
  { href: "/admin/staff", label: "Судді", icon: Users, adminOnly: true, match: (path: string) => path.startsWith("/admin/staff") },
];

export default function AdminNav({ role = "admin", children }: { role?: StaffRole; children?: ReactNode }) {
  const pathname = usePathname();
  const visible = items.filter((item) => role === "admin" || !item.adminOnly);
  return (
    <nav className="admin-nav" aria-label="Розділи панелі організатора">
      {visible.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <Link key={href} href={href} className={`admin-nav__link${active ? " admin-nav__link--active" : ""}`} aria-current={active ? "page" : undefined}>
            <Icon size={17} aria-hidden="true" /> {label}
          </Link>
        );
      })}
      {children}
    </nav>
  );
}
