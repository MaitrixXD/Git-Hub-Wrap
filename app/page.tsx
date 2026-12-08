import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { ProfileLookup } from "@/components/connect/profile-lookup";
import Link from "next/link";

export default function HomePage() {
  return (
    <PageShell>
      <main>
        <section className="hero page-container" aria-labelledby="hero-title">
          <div className="hero__copy">
            <p className="eyebrow">YOUR DEVELOPER YEAR IN REVIEW · 2026</p>
            <h1 id="hero-title">Your year in <span>code</span>.<br />Your story in commits.</h1>
            <p className="hero__description">Every commit has a story. Every project leaves a mark. Discover what your coding year looked like.</p>
            <ProfileLookup />
            <div className="hero__meta"><span>01 / YOUR PROFILE</span><span>02 / YOUR STORY</span><span>03 / YOUR YEAR</span></div>
            <Link className="preview-entry" href="/preview">Explore all Stitch screens →</Link>
          </div>
          <div className="hero-art hero-art--stitch" aria-label="Preview of an editorial developer recap poster">
            <div className="hero-art__registration" aria-hidden="true">CW—26 / ANNUAL ISSUE</div>
            <div className="hero-art__backdrop" aria-hidden="true" />
            <div className="poster poster--heatmap" aria-hidden="true"><span>ACTIVITY_LOG // 52 WEEKS</span><div>{Array.from({length:84},(_,i)=><i key={i} className={i%6===0||i%11===0?"is-active":i%4===0?"is-soft":""}/>)}</div></div>
            <div className="poster poster--back" aria-hidden="true">
              <span className="poster__tiny">THE CODE / 2026</span><span className="poster__glyph">&lt;/&gt;</span>
            </div>
            <div className="poster poster--front">
              <div className="poster__top"><span>CODEWRAPPED</span><span>VOL. 01 / 2026</span></div>
              <div className="poster__rule" />
              <p className="poster__kicker">A YEAR IN REVIEW</p>
              <p className="poster__title">YOU<br />SHOWED<br /><em>UP.</em></p>
              <div className="poster__heatmap" aria-hidden="true">{Array.from({ length: 112 }, (_, i) => <i key={i} className={i % 9 === 0 || i % 13 === 0 ? "is-active" : i % 7 === 0 ? "is-soft" : ""} />)}</div>
              <div className="poster__bottom"><span>YOUR YEAR IN CODE</span><span>SCROLL TO REVEAL ↓</span></div>
            </div>
            <div className="poster poster--mini" aria-hidden="true"><span>DEVELOPER IDENTITY</span><strong>&lt;/&gt;</strong></div>
            <div className="hero-art__caption"><span>FIG. 01</span><span>A RECAP, WITH A LITTLE MORE FEELING.</span></div>
          </div>
        </section>
        <section className="manifesto" id="how-it-works">
          <div className="manifesto__inner page-container">
            <p className="eyebrow">NOT JUST NUMBERS</p>
            <p className="manifesto__statement">The commits are the data.<br /><span>The story is yours.</span></p>
            <p className="manifesto__support">A considered look back at the projects, patterns, and little moments that made your year in code.</p>
          </div>
        </section>
        <section className="preview page-container" id="preview">
          <div className="preview__heading"><p className="eyebrow">A FEEL FOR THE STORY</p><p>Every recap is built from available GitHub data. Missing details stay missing—never made up.</p></div>
          <div className="preview__line"><span>THE 2026 ISSUE</span><span>PROFILE → CONNECTION → RECAP</span><Link href="/recap?preview=1">Explore sample story →</Link><Link href="/recap/export?preview=1">View sample poster →</Link></div>
        </section>
      </main>
    </PageShell>
  );
}
