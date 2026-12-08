import { PageShell } from "@/components/layout/page-shell";
import { CollectionStatus } from "@/components/generation/collection-status";
import { GenerationPreview } from "@/components/generation/generation-preview";
import { RevealSection } from "@/components/ui/reveal";

const stages = [
  "Gathering your GitHub activity.",
  "Exploring your repositories.",
  "Calculating your coding patterns.",
  "Discovering your developer personality.",
  "Creating your story.",
];

export default async function GeneratingPage({ searchParams }: { searchParams: Promise<{ connected?: string; year?: string; preview?:string }> }) {
  const { connected, year: yearParam,preview } = await searchParams;
  if(preview==="1")return <GenerationPreview/>;
  const year = Number(yearParam);
  const selectedYear = Number.isInteger(year) && year >= 2008 && year <= new Date().getUTCFullYear() ? year : new Date().getUTCFullYear();
  return (
    <PageShell>
      <main className="screen-main">
        <RevealSection className="generation-panel" aria-labelledby="generation-title">
          <p className="eyebrow">RECAP SYNTHESIS // {connected === "1" ? "LIVE GITHUB DATA" : "CONNECT TO BEGIN"}</p>
          <h1 id="generation-title">We’re connecting the dots in your coding year.</h1>
          <p className="generation-panel__intro">{connected === "1" ? "GitHub is connected. We’re collecting your contribution calendar and public repository metadata." : "Connect your GitHub account to collect your activity and build a real recap."}</p>
          <div className="generation-tabs" aria-label="Generation state"><span aria-current="step">{connected === "1" ? "COLLECTING" : "READY"}</span><span>COMPLETE</span><span>ERROR</span></div>
          <ol className="generation-list" aria-label="Generation stages">
            {stages.map((stage, index) => <li key={stage}><span>{String(index + 1).padStart(2, "0")} — {stage}</span><span className={`generation-list__status ${index === 0 ? "is-current" : ""}`}>{index === 0 && connected === "1" ? "In progress" : "After connection"}</span></li>)}
          </ol>
          {connected === "1" ? <CollectionStatus year={selectedYear} /> : <div className="generation-bottom"><span>Good things take a few commits.</span><Link href="/">Find your profile →</Link></div>}
          <div className="generation-bottom"><span>Good things take a few commits.</span><span>{connected === "1" ? "GITHUB COLLECTION // LIVE" : "WAITING FOR CONNECTION"}</span></div>
        </RevealSection>
      </main>
    </PageShell>
  );
}
import Link from "next/link";
