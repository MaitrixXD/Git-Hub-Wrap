"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { StorySlide } from "@/shared/types/story";
import { OrbitalCodeVortex } from "./orbital-code-vortex";
import styles from "./developer-honor.module.css";

function BrandStar() {
  return (
    <svg className={styles.brandStar} viewBox="0 0 32 32" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <line x1="16" y1="2" x2="16" y2="30" />
        <line x1="2" y1="16" x2="30" y2="16" />
        <line x1="6.1" y1="6.1" x2="25.9" y2="25.9" />
        <line x1="25.9" y1="6.1" x2="6.1" y2="25.9" />
      </g>
    </svg>
  );
}

export function DeveloperHonor({ slide }: { slide: StorySlide }) {
  const shouldReduceMotion = useReducedMotion();
  const data = slide.visualizationData ?? {};
  const rawTitle = String(data.archetypeTitle ?? slide.headline ?? "");
  const isDefaultFixture = !rawTitle || /^the builder$/i.test(rawTitle.trim());
  const resolvedTitle = isDefaultFixture ? "The Consistency Champion" : rawTitle;
  const cleanTitle = resolvedTitle.replace(/^The\s+/i, "").trim();
  const words = cleanTitle.split(/\s+/).filter(Boolean);
  const last = words.pop() ?? "CHAMPION";
  const first = words.length ? words.join(" ") : "CONSISTENCY";

  const rawDesc = String(data.archetypeDescription ?? slide.narrative ?? "");
  const description =
    !rawDesc || rawDesc === "Your year includes recorded contributions."
      ? "For showing up throughout your year."
      : rawDesc;

  const reveal = (delay: number) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section className={`honor-scene ${styles.scene}`} aria-label="Annual honor">
      <OrbitalCodeVortex className={styles.canvas} />
      <div className={styles.scrim} aria-hidden="true" />

      <motion.div className={styles.brand} {...reveal(0.05)}>
        <BrandStar />
        <span>GHATA WRAP</span>
      </motion.div>

      <div className={styles.copy}>
        <motion.p className={styles.eyebrow} {...reveal(0.14)}>
          <span>ANNUAL HONOR</span>
          <i aria-hidden="true" />
        </motion.p>

        <motion.h1 {...reveal(0.24)}>
          <span>THE {first.toUpperCase()}</span>
          <strong>{last.toUpperCase()}</strong>
        </motion.h1>

        <motion.p className={styles.description} {...reveal(0.36)}>
          {description}
        </motion.p>
      </div>

      <motion.button
        type="button"
        className={styles.down}
        aria-label="Continue to next chapter"
        onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }))}
        {...reveal(0.46)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </motion.button>
    </section>
  );
}
