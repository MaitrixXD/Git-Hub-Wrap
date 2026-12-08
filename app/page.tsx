import Link from "next/link";
import { ProfileLookup } from "@/components/connect/profile-lookup";
import { RevealArticle, RevealBlock, RevealFooter, RevealHeader, RevealNav, RevealSection } from "@/components/ui/reveal";
import { sampleRecap } from "@/shared/fixtures/recap";

function Brand() {
  return <Link className="landing-brand" href="/" aria-label="CodeWrapped home"><span aria-hidden="true">&lt;/&gt;</span> CodeWrapped <small>// 2026</small></Link>;
}

export default function HomePage() {
  return (
    <div className="page-shell landing-page" id="top">
      <RevealHeader className="landing-header">
        <Brand />
        <RevealNav className="landing-nav" aria-label="Main navigation">
          <a href="#experience">How it works</a><a href="#preview">Preview</a><a href="#privacy">About</a>
          <a className="landing-nav__cta" href="#profile-lookup">Connect GitHub <span aria-hidden="true">↗</span></a>
        </RevealNav>
      </RevealHeader>

      <main>
        <RevealSection className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero__copy">
            <p className="landing-eyebrow"><span /> YOUR DEVELOPER YEAR IN REVIEW · 2026</p>
            <h1 id="landing-title">Your year in code.<br /><em>Your story</em> in commits.</h1>
            <p className="landing-lede">Every commit has a story. Every project leaves a mark. Discover what your coding year looked like.</p>
            <div id="profile-lookup"><ProfileLookup variant="landing" /></div>
            <div className="landing-steps"><span>01 / YOUR PROFILE</span><i>→</i><span>02 / YOUR STORY</span><i>→</i><span>03 / YOUR YEAR</span></div>
          </div>
          <div className="landing-art" aria-label="Illustrative CodeWrapped recap artwork">
            <div className="landing-art__orbit" aria-hidden="true" />
            <div className="landing-art__label">CW—26 <span>ANNUAL ISSUE</span></div>
            <div className="landing-art__sheet landing-art__sheet--back"><small>YOUR YEAR / 2026</small><b>&lt;/&gt;</b><span>IDEAS INTO IMPACT</span></div>
            <div className="landing-art__sheet landing-art__sheet--front"><div className="landing-art__sheethead"><span>CODEWRAPPED</span><span>VOL. 01 / 2026</span></div><div className="landing-art__rule"/><small>A YEAR IN REVIEW</small><strong>YOU<br/>SHOWED<br/><em>UP.</em></strong><div className="landing-art__heat" aria-hidden="true">{Array.from({length:96},(_,i)=><i key={i} className={i%7===0||i%13===0?"hot":i%5===0?"soft":""}/>)}</div><div className="landing-art__sheetfoot"><span>YOUR YEAR IN CODE</span><span>SCROLL TO REVEAL ↓</span></div></div>
            <div className="landing-art__mini"><span>CODING IDENTITY</span><strong>✳</strong><small>A STORY IN THE MAKING</small></div>
            <div className="landing-art__caption"><span>FIG. 01</span><span>A RECAP, WITH A LITTLE MORE FEELING.</span></div>
          </div>
        </RevealSection>

        <RevealSection className="landing-intro" id="experience">
          <div className="landing-section-head"><p className="landing-eyebrow">NOT JUST NUMBERS <span>// 01</span></p><h2>Your year had more<br/>than commits.</h2><p>One year. A thousand small decisions. A few big leaps. Here’s a more human way to look back.</p></div>
          <div className="landing-chapters">
            <RevealArticle className="landing-chapter"><span className="landing-chapter__index">01 / RHYTHM</span><div className="landing-rhythm" aria-hidden="true">{Array.from({length:42},(_,i)=><i key={i} style={{"--bar":`${18+(i*19%76)}%`} as React.CSSProperties}/>)}</div><h3>Find your flow.</h3><p>See the patterns behind your year: your steady seasons, your sprints, and the moments you kept coming back.</p></RevealArticle>
            <RevealArticle className="landing-chapter"><span className="landing-chapter__index">02 / IDENTITY</span><div className="landing-identity" aria-hidden="true"><span>YOUR CODE</span><strong>{"{ }"}</strong><i>SHAPED BY CURIOSITY</i></div><h3>Meet your maker self.</h3><p>From the languages you reach for to the hours you get in the zone, your habits tell a story of their own.</p></RevealArticle>
            <RevealArticle className="landing-chapter"><span className="landing-chapter__index">03 / CREATIONS</span><div className="landing-creation" aria-hidden="true"><small>RECENTLY IN YOUR ORBIT</small><strong>↗</strong><i>PROJECTS · PEOPLE · PROGRESS</i></div><h3>Remember what you made.</h3><p>Revisit the projects, pull requests, and shared work that turned a blank page into something real.</p></RevealArticle>
          </div>
        </RevealSection>

        <RevealSection className="landing-preview" id="preview">
          <div className="landing-preview__head"><div><p className="landing-eyebrow">A SNEAK PEEK <span>// 02</span></p><h2>A little of what<br/>your recap can hold.</h2></div><p>Here’s a design preview of the recap format. The figures below are sample values, not your GitHub data.</p></div>
          <div className="landing-preview__cards">
            <RevealArticle className="landing-preview-card landing-preview-card--lime"><span>DESIGN PREVIEW · SAMPLE</span><small>{sampleRecap.year} / CONTRIBUTIONS</small><strong>{sampleRecap.contributions}</strong><p>little pieces of progress</p><div className="landing-preview-card__bars" aria-hidden="true">{Array.from({length:28},(_,i)=><i key={i} style={{"--bar":`${15+(i*31%82)}%`} as React.CSSProperties}/>)}</div></RevealArticle>
            <RevealArticle className="landing-preview-card landing-preview-card--violet"><span>DESIGN PREVIEW · SAMPLE</span><small>YOUR CODING RHYTHM</small><strong>{sampleRecap.streak}</strong><p>of showing up, one day at a time</p><div className="landing-preview-card__quote">“Consistency<br/>looks good on you.”</div></RevealArticle>
            <RevealArticle className="landing-preview-card landing-preview-card--coral"><span>DESIGN PREVIEW · SAMPLE</span><small>YOUR DEVELOPER IDENTITY</small><strong>{sampleRecap.personality}</strong><p>A playful label inspired by sample activity.</p><div className="landing-preview-card__glyph">✳</div></RevealArticle>
          </div>
          <div className="landing-preview__links"><span>THE STORY CAN INCLUDE</span><span>RHYTHM · LANGUAGES · PROJECTS · SURPRISES</span><Link href="/recap?preview=1">Explore sample story ↗</Link></div>
        </RevealSection>

        <RevealSection className="landing-privacy" id="privacy">
          <div className="landing-privacy__title"><p className="landing-eyebrow">YOUR CODE, YOUR CALL <span>// 03</span></p><h2>Your code<br/><em>stays yours.</em></h2><p>We turn the activity GitHub makes available into a personal recap. Your source code stays out of it.</p></div>
          <div className="landing-privacy__points"><RevealBlock><span>01</span><div><h3>Read-only access.</h3><p>We request permission to read your profile and contribution data. No repository write access.</p></div></RevealBlock><RevealBlock><span>02</span><div><h3>Your repositories stay private.</h3><p>Private repository details and source code aren’t collected for your recap.</p></div></RevealBlock><RevealBlock><span>03</span><div><h3>You’re in control.</h3><p>Connect when you’re ready. You can revoke access from your GitHub settings.</p></div></RevealBlock></div>
        </RevealSection>

        <RevealSection className="landing-final" aria-labelledby="landing-final-title">
          <p className="landing-eyebrow">YOUR YEAR, REFRAMED</p><h2 id="landing-final-title">The commits are the data.<br/><em>The story is yours.</em></h2><p>Start with your GitHub profile. We’ll take it from there.</p><div id="final-profile-lookup"><ProfileLookup variant="landing" /></div>
        </RevealSection>
      </main>

      <RevealFooter className="landing-footer"><Brand/><div className="landing-footer__links"><a href="#experience">How it works</a><a href="#privacy">Privacy</a><Link href="/recap?preview=1">Sample recap</Link><a href="https://github.com/MaitrixXD/Git-Hub-Wrap" target="_blank" rel="noreferrer">GitHub ↗</a></div><span>BUILT FOR THE THINGS YOU SHIPPED.</span></RevealFooter>
    </div>
  );
}
