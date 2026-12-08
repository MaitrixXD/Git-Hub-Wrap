import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="brand" href="/" aria-label="CodeWrapped home">
          <span className="brand__mark" aria-hidden="true">&lt;/&gt;</span>
          <span>CodeWrapped</span>
          <span className="brand__year">// 2026</span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#how-it-works">HOW IT WORKS</a>
          <a href="#preview">THE RECAP</a>
          <span className="site-nav__status"><span /> READ-ONLY BY DESIGN</span>
        </nav>
      </div>
    </header>
  );
}
