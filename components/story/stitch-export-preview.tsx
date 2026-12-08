"use client";

import Link from "next/link";
import { useState } from "react";
import { sampleRecap } from "@/shared/fixtures/recap";
import { PngDownload } from "@/components/story/png-download";
import { stitchStory } from "@/shared/fixtures/stitch-story";
import { RevealSection } from "@/components/ui/reveal";

const formats = [["landscape", "Landscape social card", "1200 × 630"], ["portrait", "Portrait social poster", "1080 × 1350"], ["story", "Vertical story format", "1080 × 1920"]] as const;
const posterMetrics = [
  ["LONGEST STREAK", sampleRecap.streak],
  ["TOP LANGUAGE", sampleRecap.language],
  ["DEVELOPER PERSONALITY", sampleRecap.personality.toUpperCase()],
  ["BIGGEST PROJECT", sampleRecap.project.toUpperCase()],
] as const;

export function StitchExportPreview() {
  const [format, setFormat] = useState<"portrait" | "landscape" | "story">("portrait");
  return <main>
    <div className="poster-export">
      <RevealSection className="poster-export__actions">
        <p className="eyebrow">COLLECTIBLE EDITION // {sampleRecap.year}</p>
        <h1>Your year.<br/>Your code.<br/><span className="accent-lime">Your story.</span></h1>
        <p>Your {sampleRecap.year} developer recap is ready. <b>Design preview · sample values</b></p>
        <div className="export-actions">
          <PngDownload targetId="fixture-poster" filename={`codewrapped-${sampleRecap.year}-${format}.png`} label="Download recap" format={format}/>
          <div className="export-format" role="radiogroup" aria-label="Export format">{formats.map(([value,label,size]) => <button key={value} type="button" role="radio" aria-checked={format===value} onClick={() => setFormat(value)}><span>{label}</span><small>{size}</small></button>)}</div>
          <button className="button button--secondary" disabled>Copy share link · preview only</button>
          <Link className="button button--quiet" href="/recap?preview=1">Replay story</Link>
        </div>
        <p className="preview-label">PREVIEW MODE · SHARING IS DISABLED</p>
      </RevealSection>
      <article id="fixture-poster" className="poster-export__poster" aria-label="Sample CodeWrapped poster">
        <div className="poster-export__header"><div><span className="poster-export__brand">CODEWRAPPED // {sampleRecap.year}</span><span className="poster-export__handle">@{sampleRecap.username}</span></div><div className="poster-export__identity-emblem" aria-hidden="true">◇</div></div>
        <div className="poster-export__hero"><div><strong>{sampleRecap.contributions}</strong><span>TOTAL CONTRIBUTIONS</span></div><div className="poster-export__heatmap" aria-label="Sample contribution activity">{Array.from({length:30},(_,index) => <i key={index} style={{opacity:index%5===0?.9:index%7===0?.55:.12}}/>)}</div></div>
        <div className="poster-export__metrics">{posterMetrics.map(([label,value]) => <div className="poster-export__metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        <div className="poster-export__signature"><span><small>YOUR {sampleRecap.year} AWARD</small><strong>{sampleRecap.award.toUpperCase()}</strong></span><span>DESIGN PREVIEW · SAMPLE VALUES</span></div>
      </article>
    </div>
    <RevealSection className="story-collection"><p className="eyebrow">INDIVIDUAL STORY SLIDES // DESIGN PREVIEW</p><div className="story-collection__items">{stitchStory.slides.map((slide,index) => <article className="story-collection__item" key={slide.id}><span>{String(index+1).padStart(2,"0")}</span><span>{slide.headline}</span><Link href={`/recap?preview=1&slide=${index}`}>Open chapter →</Link><PngDownload slide={slide} year={sampleRecap.year} slideIndex={index} slideCount={stitchStory.slides.length} filename={`codewrapped-${sampleRecap.year}-${slide.id}.png`} label="Download PNG"/></article>)}</div></RevealSection>
  </main>;
}
