import Link from "next/link";

export default function GeneratingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-shell">
      <header className="workflow-header">
        <div className="workflow-header__inner">
          <Link className="brand" href="/" aria-label="CodeWrapped home"><span className="brand__mark" aria-hidden="true">&lt;/&gt;</span><span>CodeWrapped</span></Link>
          <nav className="workflow-steps" aria-label="Recap steps"><span>01 Profile</span><span aria-hidden="true">→</span><span aria-current="step">02 Generating</span><span aria-hidden="true">→</span><span>03 Your story</span></nav>
        </div>
      </header>
      {children}
      <footer className="workflow-footer"><span>STEP 02 → 03 // STORY SYNTHESIS</span><span>GOOD THINGS TAKE A FEW COMMITS.</span></footer>
    </div>
  );
}
