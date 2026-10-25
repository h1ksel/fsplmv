"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Link2, Trophy } from "lucide-react";

const items = [
  { href: "/admin", label: "Турніри", icon: Trophy, match: (path: string) => path === "/admin" || (path.startsWith("/admin/") && !path.startsWith("/admin/links")) },
  { href: "/admin/links", label: "Посилання сайту", icon: Link2, match: (path: string) => path.startsWith("/admin/links") },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="admin-nav" aria-label="Розділи панелі організатора">
      {items.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <Link key={href} href={href} className={`admin-nav__link${active ? " admin-nav__link--active" : ""}`} aria-current={active ? "page" : undefined}>
            <Icon size={17} aria-hidden="true" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
