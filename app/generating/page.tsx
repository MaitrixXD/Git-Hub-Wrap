import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { CollectionStatus } from "@/components/generation/collection-status";
import { GenerationPreview } from "@/components/generation/generation-preview";
import { GenerationSequence } from "@/components/generation/generation-sequence";
import { RevealSection } from "@/components/ui/reveal";

export default async function GeneratingPage({ searchParams }: { searchParams: Promise<{ connected?: string; year?: string; preview?:string }> }) {
  const { connected, year: yearParam,preview } = await searchParams;
  if(preview==="1")return <GenerationPreview/>;
  const isMockPreview = preview === "mock";
  const isConnected = connected === "1" || isMockPreview;
  const year = Number(yearParam);
  const selectedYear = Number.isInteger(year) && year >= 2008 && year <= new Date().getUTCFullYear() ? year : new Date().getUTCFullYear();
  return (
    <PageShell>
      <main className="screen-main">
        <RevealSection className="generation-panel" aria-labelledby="generation-title">
          <GenerationSequence connected={isConnected} mock={isMockPreview} />
          {isConnected ? <CollectionStatus year={selectedYear} mock={isMockPreview} /> : <div className="generation-bottom"><span>Good things take a few commits.</span><Link href="/">Find your profile →</Link></div>}
          <div className="generation-bottom"><span>Good things take a few commits.</span><span>{isMockPreview ? "MOCK DATA // PREVIEW" : isConnected ? "GITHUB COLLECTION // LIVE" : "WAITING FOR CONNECTION"}</span></div>
        </RevealSection>
      </main>
    </PageShell>
  );
}
