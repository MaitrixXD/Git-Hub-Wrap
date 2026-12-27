"use client";

import { memo, useEffect, useId, useState, type CSSProperties } from "react";
import { ridgePaths } from "./coding-dna-ridges";
import type { AnalyticsReport } from "@/shared/types/analytics";
import { codingDnaValue } from "@/shared/coding-dna-presentation";
import styles from "./coding-dna-chapter.module.css";

const dimensions = [
  { id: "consistency", label: "Consistency", color: "#a8c4ff" },
  { id: "repository-focus", label: "Repository Focus", color: "#b69aff" },
  { id: "collaboration", label: "External Collaboration", color: "#a6c99e" },
  { id: "commit-time", label: "Commit-Time Pattern", color: "#efba95" },
  { id: "language-specialization", label: "Language Specialization", color: "#a8c4ff" },
] as const;

function Icon({ id }: { id: string }) {
  const paths: Record<string, React.ReactNode> = {
    consistency: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
    "repository-focus": <><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 5v8l9 5 9-5V8m-9 5v8"/></>,
    collaboration: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2H3Zm13-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1"/></>,
    "commit-time": <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/></>,
    "language-specialization": <><path d="m8 6-5 6 5 6m8-12 5 6-5 6m-3-15-3 18"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[id]}</svg>;
}

// Individually shaped ridges follow the swept core and broken outer ridges
// of the fingerprint in the reference.


const Fingerprint = memo(function Fingerprint() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return <svg className={styles.fingerprint} viewBox="0 0 440 540" role="img" aria-label="Sculptural fingerprint formed from layered metallic ridges">
    <defs>
      <linearGradient id={`${id}-metal`} x1="55" y1="15" x2="355" y2="525" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#a7b3c9"/><stop offset=".13" stopColor="#64728a"/>
        <stop offset=".29" stopColor="#39445a"/><stop offset=".42" stopColor="#7384a3"/>
        <stop offset=".58" stopColor="#45536d"/><stop offset=".78" stopColor="#303b51"/><stop offset="1" stopColor="#1a2232"/>
      </linearGradient>
      <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#d6e0f4" stopOpacity=".8"/><stop offset=".42" stopColor="#a5b7d9" stopOpacity=".6"/>
        <stop offset=".8" stopColor="#485774" stopOpacity=".25"/><stop offset="1" stopColor="#7484a3" stopOpacity=".4"/>
      </linearGradient>
      <filter id={`${id}-shadow`} x="-30%" y="-20%" width="160%" height="150%"><feGaussianBlur stdDeviation="5"/></filter>
      <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d8e5ff" stopOpacity="0"/>
        <stop offset=".5" stopColor="#d8e5ff" stopOpacity=".65"/>
        <stop offset="1" stopColor="#d8e5ff" stopOpacity="0"/>
      </linearGradient>
      <mask id={`${id}-mask`}><g fill="none" stroke="white" strokeWidth="13" strokeLinecap="butt">
        {ridgePaths.map((d, i) => <path key={i} d={d}/>)}
      </g></mask>
    </defs>
    <g className={styles.ridgeFloat} fill="none" strokeLinecap="butt" strokeLinejoin="round">
      {ridgePaths.map((d, i) => <g key={i} data-moving-ridge className={styles.ridge} style={{"--ridge":i} as CSSProperties}>
        <path pathLength="1" d={d} stroke="#03050a" strokeWidth="22" opacity=".7" transform="translate(3 8)" filter={`url(#${id}-shadow)`}/>
        <path pathLength="1" d={d} stroke="#202a3b" strokeWidth="15" transform="translate(2 5)"/>
        <path pathLength="1" d={d} stroke={`url(#${id}-metal)`} strokeWidth="13"/>
        <path pathLength="1" d={d} stroke={`url(#${id}-edge)`} strokeWidth="1.4" transform="translate(-1 -5)"/>
      </g>)}
      <rect className={styles.grain} width="440" height="540" filter={`url(#${id}-grain)`} mask={`url(#${id}-mask)`} opacity=".15" pointerEvents="none"/>
    <g mask={`url(#${id}-mask)`} pointerEvents="none">
        <rect className={styles.sheen} x="-440" y="0" width="440" height="540" fill={`url(#${id}-sheen)`}/>
      </g>
      </g>
  </svg>;
});

const explanations: Record<string, string> = {
  consistency: "Active contribution dates divided by returned calendar dates.",
  "repository-focus": "Observed commits in the most-used repository divided by total observed commits.",
  collaboration: "Observed external repositories divided by external and visible owned repositories combined.",
  "commit-time": "Share of observed commits in the most frequent UTC time window. Commit timestamps do not measure hours worked.",
  "language-specialization": "Leading language's share of current code bytes in included repositories, not just code authored this year.",
};

function MetricCard({ dimension, value, index, interpretation, evidence }: { dimension: typeof dimensions[number]; value: number | null; index: number; interpretation?: string; evidence?: string }) {
  const percentage = value === null ? null : Math.round(value * 100);
  const [animatedValue, setAnimatedValue] = useState<number | null>(() => (percentage === null ? null : percentage > 0 ? 1 : 0));

  useEffect(() => {
    if (percentage === null) {
      setAnimatedValue(null);
      return;
    }
    if (percentage <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAnimatedValue(percentage);
      return;
    }

    const startVal = 1;
    const delayMs = 200 + index * 220;
    const durationMs = 950;
    let rafId = 0;
    let startTime: number | null = null;

    setAnimatedValue(startVal);

    const timerId = window.setTimeout(() => {
      const step = (now: number) => {
        if (startTime === null) startTime = now;
        const elapsed = now - startTime;
        const t = Math.min(elapsed / durationMs, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const current = startVal + (percentage - startVal) * eased;
        setAnimatedValue(t >= 1 ? percentage : current);
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        }
      };
      rafId = window.requestAnimationFrame(step);
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [percentage, index]);

  const shown = animatedValue === null ? null : Math.round(animatedValue);
  const barWidth = animatedValue === null ? "0%" : `${animatedValue.toFixed(2)}%`;

  return <article className={`${styles.card} ${styles[`card${index}`]}`} style={{"--accent":dimension.color,"--order":index} as CSSProperties}>
    <details className={styles.metricDetails}>
    <summary aria-label={`Details for ${dimension.label}`}>
    <div className={styles.cardTop}><span className={styles.icon}><Icon id={dimension.id}/></span><span>{dimension.label}</span></div>
    <div className={styles.cardBottom}>
      <strong aria-label={percentage === null ? "Unavailable" : `${percentage} percent`}>{shown === null ? "Unavailable" : `${shown}%`}</strong>
      <div className={styles.meter} role={percentage === null ? undefined : "progressbar"} aria-label={dimension.label} aria-valuemin={percentage === null ? undefined : 0} aria-valuemax={percentage === null ? undefined : 100} aria-valuenow={shown ?? undefined}>
        <span style={{width: barWidth}}/>
      </div>
    </div>
    </summary>
    <div className={styles.metricExplanation}>
      <strong>{dimension.label}</strong>
      {percentage !== null && <p>{percentage}% · {explanations[dimension.id]}</p>}
      <p>{interpretation || explanations[dimension.id]}</p>
      {evidence && <p>{evidence}</p>}
      {value === null && <p>Unavailable from the collected data.</p>}
    </div>
    </details>
  </article>;
}

export function CodingDnaChapter({ data, analytics = null }: { data: unknown; analytics?: AnalyticsReport | null; preview?: boolean }) {
  const language = analytics?.metrics.topLanguages.value?.[0];
  const days = analytics?.metrics.contributionDays.value;
  const evidence: Record<string, string | undefined> = {
    consistency: typeof days === "number" ? `${days.toLocaleString()} active contribution dates observed.` : undefined,
    "language-specialization": language ? `${language.name} · ${(language.share * 100).toFixed(1)}% of included language bytes.` : undefined,
  };
  return <section className={styles.chapter} aria-label="Coding DNA">
    <svg className={styles.architecture} viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="dna-plane-a" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#303640" stopOpacity=".7"/><stop offset=".55" stopColor="#161a21" stopOpacity=".45"/><stop offset="1" stopColor="#080a0e" stopOpacity="0"/></linearGradient>
        <linearGradient id="dna-plane-b" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#1a1e26"/><stop offset=".55" stopColor="#333944"/><stop offset="1" stopColor="#11151c"/></linearGradient>
        <filter id="dna-plane-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
        <pattern id="dna-plane-texture" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" filter="url(#dna-plane-grain)"/></pattern>
      </defs>
      <path d="M1100 0H1360L760 900H710Z M1600 100V610L1380 900H1190Z" fill="url(#dna-plane-a)"/>
      <path d="M0 530 527 739 930 900H0Z" fill="url(#dna-plane-b)" opacity=".75"/>
      <path d="M0 530 527 739 930 900" fill="none" stroke="#b9c6d9" strokeOpacity=".55" strokeWidth="1.5"/>
      <path d="m0 752 320 95 207-108v161H0Z" fill="#080a0e" opacity=".7"/>
      <path d="M0 530 527 739 930 900 527 739 320 847 0 752Z M1100 0H1360L1260 145 1050 190Z" fill="url(#dna-plane-texture)" opacity=".12"/>
      <path d="M527 0v900M332 660v240M1545 530v255" stroke="#a4b3c9" strokeOpacity=".23" fill="none"/>
    </svg>
    <div className={styles.editorial}>
      <p className={styles.kicker}>YOUR CODING FINGERPRINT <i/></p>
      <h1>This is your<br/><span>coding</span> DNA.</h1>
      <p className={styles.description}>A visual fingerprint built from activity, language mix, and rhythm.</p>
    </div>
    <div className={styles.annotation}><i/><span>FIVE DIMENSIONS.<br/>ONE UNIQUE YOU.</span></div>
    <div className={styles.exhibit}>
      <div className={styles.orbit} aria-hidden="true"><span/></div>
      <div className={styles.fingerPosition}><Fingerprint/></div>
      {dimensions.map((dimension, index) => <MetricCard key={dimension.id} dimension={dimension} index={index} evidence={evidence[dimension.id]} value={codingDnaValue(data, dimension.id)} interpretation={Array.isArray(data) ? data.find(item => item?.id === dimension.id)?.interpretation : undefined}/>)}
    </div>
  </section>;
}
