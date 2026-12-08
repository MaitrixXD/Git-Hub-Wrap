"use client";

import { useCallback, useEffect, useState } from "react";
import type { GeneratedStory } from "@/shared/types/story";
import Link from "next/link";
import { StoryContent } from "@/components/story/story-player";
import { AnimatePresence } from "framer-motion";
import { RevealHeader, RevealNav } from "@/components/ui/reveal";

export function SharedStory({ id }: { id: string }) {
  const [story, setStory] = useState<GeneratedStory | null>(null);
  const [missing, setMissing] = useState(false);
  const [index, setIndex] = useState(0);
  const slides = story?.slides.filter((slide) => slide.displayEligibility.eligible) ?? [];
  const move = useCallback((delta: number) => setIndex((current) => {
    if (!slides.length) return 0;
    return delta > 0 ? (current + 1) % slides.length : Math.max(0, current - 1);
  }), [slides.length]);

  useEffect(() => {
    let active = true;
    fetch(`/api/public-shares/${id}`).then(async (response) => {
      if (!response.ok) throw new Error("SHARE_UNAVAILABLE");
      return response.json();
    }).then((body: { story: GeneratedStory }) => {
      if (active) setStory(body.story);
    }).catch(() => {
      if (active) setMissing(true);
    });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [move]);

  if (!story) return missing
    ? <main className="error-state"><h1>Shared recap unavailable</h1><p>This link may have been revoked or expired.</p></main>
    : <main className="story-page"><p role="status">Loading shared recap…</p></main>;
  if (!slides.length) return <main className="error-state"><h1>This recap has no available slides.</h1><Link href="/">Create a recap</Link></main>;

  const slide = slides[index];
  return <main className="story-page">
    <RevealHeader className="story-topbar">
      <Link href="/" className="story-logo">CodeWrapped <span className="brand__year">// {story.year}</span></Link>
      <div className="story-progress" aria-label="Story progress">{slides.map((item, itemIndex) => <button key={item.id} aria-label={`Go to slide ${itemIndex + 1}`} aria-current={itemIndex === index ? "step" : undefined} className={itemIndex < index ? "is-complete" : ""} onClick={() => setIndex(itemIndex)} />)}</div>
      <span className="story-skip">SHARED RECAP</span>
    </RevealHeader>
    <AnimatePresence mode="wait" initial={false}><StoryContent key={slide.id} slide={slide} index={index} count={slides.length} /></AnimatePresence>
    <RevealNav className="story-controls" aria-label="Shared story navigation">
      <button className="button button--secondary" disabled={!index} onClick={() => move(-1)}>← Previous</button>
      <div className="story-controls__right"><button className="button button--primary" onClick={() => move(1)}>{index === slides.length - 1 ? "Replay story ↻" : "Next chapter →"}</button></div>
    </RevealNav>
  </main>;
}
