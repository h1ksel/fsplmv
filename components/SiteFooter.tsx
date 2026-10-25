import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p>ФСПЛМВ — платформа шкільних турнірів</p>
        <p className="muted">Сайт працює в демонстраційному режимі. Дані на сторінках — зразки.</p>
        <Link href="/about" className="text-link">Про проєкт</Link>
      </div>
    </footer>
  );
}
