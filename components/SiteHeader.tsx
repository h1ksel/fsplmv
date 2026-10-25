import Link from "next/link";
import Logo from "./Logo";
import MainNav from "./MainNav";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="brand" aria-label="ФСПЛМВ — на головну">
          <Logo />
          <span className="brand__name">ФСПЛМВ</span>
        </Link>
        <MainNav />
      </div>
    </header>
  );
}
