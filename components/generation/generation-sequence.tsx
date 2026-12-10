"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const stages = [
  "Gathering your GitHub activity.",
  "Exploring your repositories.",
  "Calculating your coding patterns.",
  "Discovering your developer personality.",
  "Creating your story.",
];

export function GenerationSequence({ connected, mock = false }: { connected: boolean; mock?: boolean }) {
  const reduceMotion = useReducedMotion();
  const [status, setStatus] = useState<"collecting" | "complete" | "error">("collecting");
  const initial = reduceMotion ? false : { opacity: 0, y: 10 };
  const reveal = { opacity: 1, y: 0 };
  const ease = [0.22, 1, 0.36, 1] as const;

  useEffect(() => {
    const updateStatus = (event: Event) => {
      const next = (event as CustomEvent<"complete" | "error">).detail;
      if (next === "complete" || next === "error") setStatus(next);
    };
    window.addEventListener("generation-status", updateStatus);
    return () => window.removeEventListener("generation-status", updateStatus);
  }, []);

  const duration = reduceMotion ? 0.01 : 0.48;

  return (
    <>
      <motion.p className="eyebrow" initial={initial} animate={reveal} transition={{ duration: reduceMotion ? 0.01 : 0.42, ease }}>
        RECAP SYNTHESIS // {mock ? "MOCK GITHUB DATA" : connected ? "LIVE GITHUB DATA" : "CONNECT TO BEGIN"}
      </motion.p>
      <motion.h1 id="generation-title" initial={initial} animate={reveal} transition={{ duration, delay: reduceMotion ? 0 : 0.06, ease }}>
        We’re connecting the dots in your coding year.
      </motion.h1>
      <motion.p className="generation-panel__intro" initial={initial} animate={reveal} transition={{ duration, delay: reduceMotion ? 0 : 0.14, ease }}>
        {connected ? "GitHub is connected. We’re collecting your contribution calendar and public repository metadata." : "Connect your GitHub account to collect your activity and build a real recap."}
      </motion.p>
      <motion.div className={`generation-tabs generation-tabs--${status}`} aria-label="Generation state" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduceMotion ? 0.01 : 0.42, delay: reduceMotion ? 0 : 0.2 }}>
        <i aria-hidden="true" className="generation-tabs__indicator" />
        <span aria-current={status === "collecting" ? "step" : undefined}>{connected ? "COLLECTING" : "READY"}</span><span aria-current={status === "complete" ? "step" : undefined}>COMPLETE</span><span aria-current={status === "error" ? "step" : undefined}>ERROR</span>
      </motion.div>
      <ol className="generation-list" aria-label="Generation stages">
        {stages.map((stage, index) => (
          <motion.li
            key={stage}
            initial={initial}
            whileInView={reveal}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.4, delay: reduceMotion ? 0 : index * 0.055, ease }}
          >
            <span>{String(index + 1).padStart(2, "0")} — {stage}</span>
            <span className={`generation-list__status ${index === 0 ? "is-current" : ""}`}>
              {index === 0 && connected ? "In progress" : "After connection"}
            </span>
          </motion.li>
        ))}
      </ol>
    </>
  );
}
