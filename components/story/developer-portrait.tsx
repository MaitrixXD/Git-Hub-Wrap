"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { StorySlide } from "@/shared/types/story";
import { LanguageIcon } from "./language-icon";
import s from "./developer-portrait.module.css";

type Portrait = {
  year?: number;
  archetype?: string | null;
  archetypeDescription?: string | null;
  commits?: number | null;
  repositories?: number | null;
  pullRequests?: number | null;
  contributions?: number | null;
  language?: { name: string; share: number } | null;
  peakMonth?: { label: string; contributions: number } | null;
  streak?: { days: number } | null;
  dimensions?: Array<{ label: string; value: number | null }>;
  summary?: string;
};

function useCountUp(target: number | null | undefined, delayMs: number, durationMs: number, reducedMotion: boolean) {
  const [value, setValue] = useState<number | null>(() => {
    if (target == null) return null;
    if (reducedMotion || target === 0) return target;
    return 0;
  });

  useEffect(() => {
    if (target == null) {
      setValue(null);
      return;
    }
    if (reducedMotion || target <= 0) {
      setValue(target);
      return;
    }

    let rafId = 0;
    let startTime: number | null = null;
    setValue(0);

    const timerId = window.setTimeout(() => {
      const step = (now: number) => {
        if (startTime === null) startTime = now;
        const t = Math.min((now - startTime) / durationMs, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        setValue(t >= 1 ? target : target * eased);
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
  }, [target, delayMs, durationMs, reducedMotion]);

  return value;
}

function PortraitArt({ reducedMotion }: { reducedMotion: boolean }) {
  const drawTransition = (delay: number, duration: number) =>
    reducedMotion
      ? { duration: 0 }
      : {
          pathLength: { duration, delay, ease: [0.22, 1, 0.36, 1] as const },
          opacity: { duration: 0.25, delay },
        };

  return (
    <svg className={s.art} viewBox="0 0 360 330" aria-hidden="true">
      <defs>
        <linearGradient id="portrait-metal" x2=".8" y2="1">
          <stop stopColor="#e7ff9a" />
          <stop offset=".23" stopColor="#759522" />
          <stop offset=".48" stopColor="#182309" />
          <stop offset=".7" stopColor="#a5cc37" />
          <stop offset="1" stopColor="#26330c" />
        </linearGradient>
        <linearGradient id="portrait-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f5ffca" stopOpacity="0" />
          <stop offset="0.5" stopColor="#f5ffca" stopOpacity="0.95" />
          <stop offset="1" stopColor="#f5ffca" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="portrait-head" cx=".3" cy=".2">
          <stop stopColor="#657542" />
          <stop offset=".35" stopColor="#222d16" />
          <stop offset="1" stopColor="#080d06" />
        </radialGradient>
      </defs>

      <ellipse cx="168" cy="295" rx="180" ry="40" fill="url(#portrait-metal)" transform="rotate(12 168 295)" />

      {/* Back metallic orbit — physically drawn along its elliptical path */}
      <g transform="rotate(-29 175 160)" fill="none">
        <motion.ellipse
          cx="175"
          cy="160"
          rx="165"
          ry="87"
          stroke="url(#portrait-metal)"
          strokeWidth="12"
          strokeLinecap="round"
          initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={drawTransition(0.28, 1.35)}
        />
        <motion.ellipse
          cx="175"
          cy="160"
          rx="170"
          ry="94"
          stroke="url(#portrait-metal)"
          strokeWidth="1.5"
          strokeLinecap="round"
          initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={drawTransition(0.42, 1.35)}
        />
        {!reducedMotion && (
          <ellipse
            className={s.orbitSheen}
            cx="175"
            cy="160"
            rx="165"
            ry="87"
            pathLength={1}
            stroke="url(#portrait-sheen)"
            strokeWidth="4"
            strokeLinecap="round"
          />
        )}
      </g>

      {/* GitHub Mascot */}
      <path
        d="M140 235 Q125 221 107 208 Q94 197 92 208 Q97 235 136 250 L142 283 Q177 297 213 283 L203 236 Q189 218 170 217Z"
        fill="url(#portrait-head)"
        stroke="#3e5023"
      />
      <path
        d="M103 132 Q99 104 108 83 Q126 88 143 106 Q174 98 202 108 Q216 88 234 83 Q241 109 236 134 Q254 151 246 182 Q237 217 182 226 Q130 229 105 199 Q86 174 103 132Z"
        fill="url(#portrait-head)"
        stroke="#526536"
        strokeWidth="2"
      />

      {/* Front metallic orbit — progressively draws across the mascot */}
      <g transform="rotate(29 175 170)" fill="none">
        <motion.ellipse
          cx="175"
          cy="170"
          rx="163"
          ry="70"
          stroke="url(#portrait-metal)"
          strokeWidth="5"
          strokeLinecap="round"
          initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={drawTransition(0.45, 1.35)}
        />
        <motion.ellipse
          cx="175"
          cy="170"
          rx="168"
          ry="75"
          stroke="url(#portrait-metal)"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={drawTransition(0.55, 1.35)}
        />
        {!reducedMotion && (
          <ellipse
            className={s.orbitSheenAlt}
            cx="175"
            cy="170"
            rx="163"
            ry="70"
            pathLength={1}
            stroke="url(#portrait-sheen)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}
      </g>
    </svg>
  );
}

function AnimatedNumber({
  target,
  delayMs,
  durationMs,
  reducedMotion,
}: {
  target: number | null | undefined;
  delayMs: number;
  durationMs: number;
  reducedMotion: boolean;
}) {
  const current = useCountUp(target, delayMs, durationMs, reducedMotion);
  if (current === null) return <>—</>;
  return <>{Math.round(current).toLocaleString()}</>;
}

function DnaBarRow({
  label,
  value,
  index,
  reducedMotion,
}: {
  label: string;
  value: number | null;
  index: number;
  reducedMotion: boolean;
}) {
  const targetPct = value == null ? null : Math.round(value * 100);
  const animated = useCountUp(targetPct, 960 + index * 140, 880, reducedMotion);
  const displayPct = animated === null ? "—" : `${Math.round(animated)}%`;
  const barWidth = animated === null ? "0%" : `${animated.toFixed(1)}%`;

  return (
    <div>
      <span>{label}</span>
      <i>
        <b style={{ width: barWidth }} />
      </i>
      <span>{displayPct}</span>
    </div>
  );
}

export function DeveloperPortrait({ slide }: { slide: StorySlide }) {
  const reducedMotion = Boolean(useReducedMotion());
  const d = (slide.visualizationData?.portrait ?? {}) as Portrait;

  const langShareTarget = d.language ? Number((d.language.share * 100).toFixed(1)) : null;
  const animatedLangShare = useCountUp(langShareTarget, 660, 920, reducedMotion);
  const langBarWidth = animatedLangShare === null ? "0%" : `${Math.min(100, animatedLangShare).toFixed(1)}%`;

  const strengthLevel = d.streak?.days ? Math.min(100, Math.max(25, Math.round((d.streak.days / 30) * 100))) : 68;
  const animatedStrength = useCountUp(strengthLevel, 920, 880, reducedMotion);

  const cardMotion = (index: number) =>
    reducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18, scale: 0.92 },
          animate: { opacity: 1, y: 0, scale: 1 },
          transition: {
            duration: 0.56,
            delay: 0.36 + index * 0.08,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  const innerReveal = (delay: number, y = 10) =>
    reducedMotion
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section className={`developer-portrait ${s.page}`} data-reduced-motion={reducedMotion ? "true" : undefined}>
      <div className={s.intro}>
        <motion.h1
          initial={reducedMotion ? false : { opacity: 0, x: -34 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.68, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          Your
          <br />
          Developer
          <br />
          Portrait
        </motion.h1>
        <motion.p
          initial={reducedMotion ? false : { opacity: 0, x: -22 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.62, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          A YEAR OF CODE,
          <br /> CONTRIBUTIONS AND
          <br /> CURIOSITY.
        </motion.p>
        <PortraitArt reducedMotion={reducedMotion} />
      </div>

      <div className={s.grid}>
        <motion.article className={s.card} {...cardMotion(0)}>
          <header>
            <span aria-hidden="true">◈</span>Developer Archetype
          </header>
          <div className={s.content}>
            <strong>{d.archetype ?? "Unavailable"}</strong>
            <p>{d.archetypeDescription ?? "Insufficient activity data."}</p>
          </div>
        </motion.article>

        <motion.article className={s.card} {...cardMotion(1)}>
          <header>
            <span aria-hidden="true">▥</span>Year in Numbers
          </header>
          <div className={s.content}>
            <div className={s.numbers}>
              {[
                ["Commits", d.commits, 820],
                ["Repositories", d.repositories, 940],
                ["PRs", d.pullRequests, 740],
                ["Contributions", d.contributions, 1080],
              ].map(([label, v, dur], idx) => (
                <div key={String(label)}>
                  <strong>
                    <AnimatedNumber
                      target={v as number | null | undefined}
                      delayMs={460 + idx * 70}
                      durationMs={Number(dur)}
                      reducedMotion={reducedMotion}
                    />
                  </strong>
                  <p>{label}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.article>

        <motion.article className={s.card} {...cardMotion(2)}>
          <header>
            <span aria-hidden="true">‹/›</span>Signature Language
          </header>
          <div className={s.content}>
            <motion.strong className={s.blockStrong} {...innerReveal(0.6)}>
              {d.language?.name ?? "Unavailable"}
            </motion.strong>
            <motion.p {...innerReveal(0.7, 6)}>
              {d.language
                ? `${(animatedLangShare ?? 0).toFixed(1)}% of included language bytes`
                : "No language data"}
            </motion.p>
            {d.language && (
              <div className={s.langMeter} aria-hidden="true">
                <span style={{ width: langBarWidth }} />
              </div>
            )}
            {d.language && <LanguageIcon name={d.language.name} />}
          </div>
        </motion.article>

        <motion.article className={s.card} {...cardMotion(3)}>
          <header>
            <span aria-hidden="true">♜</span>Biggest Achievement
          </header>
          <div className={s.content}>
            <motion.strong className={s.blockStrong} {...innerReveal(0.68)}>
              {d.streak?.days ? `${d.streak.days}-day streak` : "Year in Code"}
            </motion.strong>
            <motion.p {...innerReveal(0.78, 6)}>Longest observed contribution streak.</motion.p>
            <motion.span
              className={s.trophy}
              aria-hidden="true"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.78 }}
              animate={{ opacity: 0.78, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.72, ease: [0.22, 1, 0.36, 1] }}
            >
              ♜
            </motion.span>
          </div>
        </motion.article>

        <motion.article className={s.card} {...cardMotion(4)}>
          <header>
            <span aria-hidden="true">▦</span>Peak Month
          </header>
          <div className={s.content}>
            <motion.strong className={`${s.blockStrong} ${s.peakSweep}`} {...innerReveal(0.76)}>
              {d.peakMonth?.label ?? "Unavailable"} {d.peakMonth && d.year}
            </motion.strong>
            <motion.p {...innerReveal(0.86, 6)}>Your most active month</motion.p>
          </div>
        </motion.article>

        <motion.article className={s.card} {...cardMotion(5)}>
          <header>
            <span aria-hidden="true">ϟ</span>Developer Strength
          </header>
          <div className={s.content}>
            <motion.strong className={s.blockStrong} {...innerReveal(0.84)}>
              {d.streak?.days ? "Consistency" : "Activity"}
            </motion.strong>
            <motion.p {...innerReveal(0.92, 6)}>
              {d.streak?.days
                ? `${d.streak.days} consecutive active days at your longest.`
                : "Based on available activity."}
            </motion.p>
            <div className={s.strengthMeter} aria-hidden="true">
              <span style={{ width: `${(animatedStrength ?? 0).toFixed(1)}%` }} />
            </div>
          </div>
        </motion.article>

        <motion.article className={s.card} {...cardMotion(6)}>
          <header>
            <span aria-hidden="true">◎</span>Coding DNA
          </header>
          <div className={s.content}>
            <div className={s.dna}>
              {(d.dimensions ?? []).slice(0, 4).map((v, idx) => (
                <DnaBarRow
                  key={v.label}
                  label={v.label}
                  value={v.value}
                  index={idx}
                  reducedMotion={reducedMotion}
                />
              ))}
              {!d.dimensions?.length && <p>Unavailable</p>}
            </div>
          </div>
        </motion.article>

        <motion.article
          className={s.summary}
          initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.62, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.header {...innerReveal(1.06, 8)}>✦ &nbsp; Year Summary</motion.header>
          <motion.p {...innerReveal(1.16, 8)}>{d.summary ?? slide.narrative}</motion.p>
        </motion.article>
      </div>
    </section>
  );
}
