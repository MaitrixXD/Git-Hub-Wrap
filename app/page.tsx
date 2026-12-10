import Link from "next/link";
import { ProfileLookup } from "@/components/connect/profile-lookup";
import { HeroMagazinePanel } from "@/components/landing/hero-magazine-panel";
import { LandingScrollReset } from "@/components/landing/landing-scroll-reset";
import { CodingIdentityStack } from "@/components/landing/coding-identity-stack";
import { AnimatedStreakCount, IdentityCodeMark, KineticIntroHeading, NightOwlStar, ProjectFlowVisual } from "@/components/landing/landing-motion-visuals";
import { FinalHeadingReveal, PrivacyRevealList, PrivacyTitleReveal } from "@/components/landing/privacy-reveal-list";
import { RevealArticle, RevealBlock, RevealFooter, RevealHeader, RevealNav, RevealSection } from "@/components/ui/reveal";
import { sampleRecap } from "@/shared/fixtures/recap";

function Brand() {
  return <Link className="landing-brand" href="/" aria-label="CodeWrapped home"><span aria-hidden="true">&lt;/&gt;</span> CodeWrapped <small>// 2026</small></Link>;
}

export default function HomePage() {
  return (
    <div className="page-shell landing-page" id="top">
      <LandingScrollReset />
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
            <div className="landing-art__orbit" aria-hidden="true"><svg viewBox="0 0 100 100"><path id="landing-art-orbit-path" className="landing-art__orbit-track" d="M 58 97 C 34 96, 8 85, 3 61 C -3 31, 18 14, 48 15 C 78 16, 98 34, 97 57 C 96 79, 81 94, 58 97"/><g className="landing-art__orbit-star"><animateMotion dur="7s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;0" keyTimes="0;0.5;1" path="M 58 97 C 34 96, 8 85, 3 61 C -3 31, 18 14, 48 15 C 78 16, 98 34, 97 57 C 96 79, 81 94, 58 97"/><path d="M0-.9 .25-.25 .9 0 .25 .25 0 .9-.25 .25-.9 0-.25-.25Z"/><circle r=".2"/></g></svg></div>
            <div className="landing-art__sheet landing-art__sheet--back"><span className="landing-art__sheet-mark-space" aria-hidden="true"/></div>
            <HeroMagazinePanel />
            <CodingIdentityStack />
          </div>
        </RevealSection>

        <RevealSection className="landing-intro" id="experience">
          <div className="landing-section-head"><p className="landing-eyebrow">NOT JUST NUMBERS <span>// 01</span></p><KineticIntroHeading/><p>One year. A thousand small decisions. A few big leaps. Here’s a more human way to look back.</p></div>
          <div className="landing-chapters">
            <RevealArticle className="landing-chapter"><span className="landing-chapter__index">01 / RHYTHM</span><div className="landing-rhythm" aria-hidden="true">{Array.from({length:42},(_,i)=><i key={i} style={{"--bar":`${18+(i*19%76)}%`,"--bar-delay":`${-i*38}ms`,"--bar-duration":`${1.2+(i*17%9)*0.1}s`,"--bar-crest":`${0.82+(i*13%5)*0.07}`,"--bar-opacity":i%3===0?".25":i%4===0?".55":".78"} as React.CSSProperties}/>)}</div><h3>Find your flow.</h3><p>See the patterns behind your year: your steady seasons, your sprints, and the moments you kept coming back.</p></RevealArticle>
            <RevealArticle className="landing-chapter"><span className="landing-chapter__index">02 / IDENTITY</span><IdentityCodeMark/><h3>Meet your maker self.</h3><p>From the languages you reach for to the hours you get in the zone, your habits tell a story of their own.</p></RevealArticle>
            <RevealArticle className="landing-chapter"><span className="landing-chapter__index">03 / CREATIONS</span><div className="landing-creation"><small>RECENTLY IN YOUR ORBIT</small><ProjectFlowVisual/><i>PROJECTS · PEOPLE · PROGRESS</i></div><h3>Remember what you made.</h3><p>Revisit the projects, pull requests, and shared work that turned a blank page into something real.</p></RevealArticle>
          </div>
        </RevealSection>

        <RevealSection className="landing-preview" id="preview">
          <div className="landing-preview__head"><div><p className="landing-eyebrow">A SNEAK PEEK <span>// 02</span></p><h2>A little of what<br/>your recap can hold.</h2></div><p>A glimpse into the milestones, patterns, and stories behind your coding year.</p></div>
          <div className="landing-preview__cards">
            <RevealArticle className="landing-preview-card landing-preview-card--lime"><span>DESIGN PREVIEW · SAMPLE</span><small>{sampleRecap.year} / CONTRIBUTIONS</small><strong>{sampleRecap.contributions}</strong><p>little pieces of progress</p><div className="landing-preview-card__bars" aria-hidden="true">{Array.from({length:28},(_,i)=><i key={i} style={{"--bar":`${15+(i*31%82)}%`,"--activity-delay":`${-i*67}ms`,"--activity-duration":`${1.8+(i*7%13)*0.1}s`,"--activity-peak":`${0.72+((Math.floor(i/3)+i%2)%5)*0.055}`} as React.CSSProperties}/>)}</div></RevealArticle>
            <RevealArticle className="landing-preview-card landing-preview-card--violet"><span>DESIGN PREVIEW · SAMPLE</span><small>YOUR CODING RHYTHM</small><AnimatedStreakCount /><p>of showing up, one day at a time</p><div className="landing-preview-card__quote">“Consistency<br/>looks good on you.”</div></RevealArticle>
            <RevealArticle className="landing-preview-card landing-preview-card--coral"><span>DESIGN PREVIEW · SAMPLE</span><small>YOUR DEVELOPER IDENTITY</small><strong>{sampleRecap.personality}</strong><p>A playful label inspired by sample activity.</p><NightOwlStar /></RevealArticle>
          </div>
          <div className="landing-preview__links"><span>THE STORY CAN INCLUDE</span><span>RHYTHM · LANGUAGES · PROJECTS · SURPRISES</span><Link href="/recap?preview=1">Explore sample story ↗</Link></div>
        </RevealSection>

        <RevealSection className="landing-privacy" id="privacy">
          <div className="landing-privacy__title"><p className="landing-eyebrow">YOUR CODE, YOUR CALL <span>// 03</span></p><PrivacyTitleReveal/><p>We turn the activity GitHub makes available into a personal recap. Your source code stays out of it.</p></div>
          <PrivacyRevealList />
        </RevealSection>

        <RevealSection className="landing-final" aria-labelledby="landing-final-title">
          <p className="landing-eyebrow">YOUR YEAR, REFRAMED</p><FinalHeadingReveal/><p>Start with your GitHub profile. We’ll take it from there.</p><div id="final-profile-lookup"><ProfileLookup variant="landing" /></div>
        </RevealSection>
      </main>

      <RevealFooter className="landing-footer"><Brand/><div className="landing-footer__links"><a href="#experience">How it works</a><a href="#privacy">Privacy</a><Link href="/recap?preview=1">Sample recap</Link><a href="https://github.com/MaitrixXD/Git-Hub-Wrap" target="_blank" rel="noreferrer">GitHub ↗</a></div><span>BUILT FOR THE THINGS YOU SHIPPED.</span></RevealFooter>
    </div>
  );
}
