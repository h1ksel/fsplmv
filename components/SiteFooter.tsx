import Link from "next/link";
import SnakeEasterEgg from "@/components/SnakeEasterEgg";
import SocialIcon from "@/components/SocialIcon";
import { safeHref } from "@/lib/links";
import { repository } from "@/lib/repository";
import type { SiteLink } from "@/types";

async function loadLinks(): Promise<SiteLink[]> {
  try {
    return await repository.getSiteLinks();
  } catch {
    return [];
  }
}

export default async function SiteFooter() {
  const links = (await loadLinks())
    .map((link) => ({ link, href: safeHref(link.url) }))
    .filter((item): item is { link: SiteLink; href: string } => item.href !== null);

  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__about">
            <p className="site-footer__brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-mark.png" alt="" className="site-footer__logo" />
              <span>ФСПЛМВ</span>
            </p>
            <p className="muted">Розклад, турнірні сітки та результати шкільних змагань</p>
          </div>
          {links.length > 0 ? (
            <nav className="social" aria-label="Наші ресурси">
              <p className="social__title">Ми в мережі</p>
              <ul className="social__list">
                {links.map(({ link, href }) => (
                  <li key={link.id}>
                    <a
                      href={href}
                      className="social__link"
                      target={href.startsWith("mailto:") ? undefined : "_blank"}
                      rel="noopener noreferrer"
                    >
                      <SocialIcon kind={link.kind} />
                      <span>{link.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
        <div className="site-footer__bottom">
          <p className="muted">© {new Date().getFullYear()} ФСПЛМВ</p>
          <span className="footer-links">
            <Link href="/privacy" className="muted footer-admin">Конфіденційність</Link>
            <Link href="/terms" className="muted footer-admin">Умови</Link>
            <Link href="/admin" className="muted footer-admin">Для організаторів</Link>
            <SnakeEasterEgg />
          </span>
        </div>
      </div>
    </footer>
  );
}
