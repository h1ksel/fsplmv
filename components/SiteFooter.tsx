import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p>ФСПЛМВ — платформа шкільних турнірів</p>
        <p className="muted">Розклад, турнірні сітки та результати шкільних змагань</p>
        <span className="footer-links">
          <Link href="/about" className="text-link">Про проєкт</Link>
          <Link href="/admin" className="muted footer-admin">Для організаторів</Link>
        </span>
      </div>
    </footer>
  );
}
