"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, Menu, X } from "lucide-react";

const links = [
  { href: "/", label: "Головна" },
  { href: "/tournaments", label: "Турніри" },
  { href: "/archive", label: "Архів" },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export default function MainNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const inAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <div className="header-right">
      {inAdmin ? null : (
        <Link href="/admin" className="header-admin-btn" aria-label="Панель організатора">
          <LayoutDashboard size={18} aria-hidden="true" />
          <span>Панель</span>
        </Link>
      )}
      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="main-nav"
        aria-label={open ? "Закрити меню" : "Відкрити меню"}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
      <nav id="main-nav" className={`nav${open ? " nav--open" : ""}`} aria-label="Основна навігація" onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <ul className="nav__list">
          {links.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={`nav__link${active ? " nav__link--active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
