"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RevealSection } from "@/components/ui/reveal";

type CollectionResponse = {
  data?: {
    year: number;
    coverage: Record<string, { state: "complete" | "partial" | "unavailable"; note?: string }>;
    rateLimit: { remaining: number | null; resetAt: string | null };
  };
  analytics?: {
    identity: {
      developerPersonality: { status: string; value: { title: string; evidence: string[] } | null };
      developerAward: { status: string; value: { title: string; evidence: string[] } | null };
      languagePersonality: { status: string; value: { title: string; evidence: string[] } | null };
    };
  };
  cache?: { hit: boolean; ttlSeconds: number };
  story?: { slides: Array<{ displayEligibility: { eligible: boolean } }> };
  error?: string;
  message?: string;
  retryAt?: string | null;
};

const mockCollection: CollectionResponse = {
  data: {
    year: 2026,
    coverage: {
      profile: { state: "complete" },
      contributions: { state: "complete" },
      repositories: { state: "partial", note: "Some repository statistics are unavailable." },
      languages: { state: "partial" },
      perRepositoryYearlyCommits: { state: "unavailable" },
      privateRepositoryMetadata: { state: "unavailable" },
      activityTimestamps: { state: "unavailable" },
      repositoryScope: { state: "complete" },
    },
    rateLimit: { remaining: 0, resetAt: null },
  },
  analytics: {
    identity: {
      developerPersonality: { status: "available", value: { title: "The Builder", evidence: ["18 public repositories were returned."] } },
      developerAward: { status: "available", value: { title: "The Steady Hand", evidence: ["Your activity returned across the year."] } },
      languagePersonality: { status: "available", value: { title: "The UI Engineer", evidence: ["TypeScript and CSS lead your public language totals."] } },
    },
  },
  cache: { hit: false, ttlSeconds: 300 },
};

export function CollectionStatus({ year, mock = false }: { year: number; mock?: boolean }) {
  const reduceMotion = useReducedMotion();
  const [result, setResult] = useState<CollectionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    let live = true;
    if (mock) {
      const timer = window.setTimeout(() => {
        if (!live) return;
        setResult({ ...mockCollection, data: { ...mockCollection.data!, year } });
        setComplete(true);
        setLoading(false);
        window.dispatchEvent(new CustomEvent("generation-status", { detail: "complete" }));
      }, 650);
      return () => { live = false; window.clearTimeout(timer); };
    }
    fetch(`/api/github/collection?year=${year}`, { cache: "no-store" })
      .then(async (response) => ({ response, body: await response.json() as CollectionResponse }))
      .then(({ response, body }) => { if (live) { setResult(response.ok ? body : { ...body, error: body.error ?? "github_unavailable" }); setComplete(response.ok); window.dispatchEvent(new CustomEvent("generation-status", { detail: response.ok ? "complete" : "error" })); } })
      .catch(() => { if (live) { setResult({ error: "github_unavailable", message: "We couldn’t reach GitHub. Please try again." }); window.dispatchEvent(new CustomEvent("generation-status", { detail: "error" })); } })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [year, mock]);

  if (loading) return <div className="collection-status" role="status"><span className="collection-status__spinner" aria-hidden="true" /> Gathering contribution and repository data from GitHub…</div>;
  if (!result) return null;
  if (result.error) return <div className="collection-error" role="alert"><strong>Collection paused.</strong><span>{result.message}</span>{result.retryAt && <time dateTime={result.retryAt}>Retry after {new Date(result.retryAt).toLocaleString()}</time>}<button className="button button--secondary" onClick={() => window.location.reload()}>Try again</button></div>;

  const entries = Object.entries(result.data?.coverage ?? {});
  const partialCount = entries.filter(([, value]) => value.state !== "complete").length;
  return <RevealSection className="collection-status collection-status--done" aria-live="polite">
    <div><strong>GitHub data collected for {result.data?.year}.</strong><span>{partialCount ? `${partialCount} data categories are partial or unavailable and will be labeled that way.` : "All requested data categories returned."}</span></div>
    <ul className="coverage-list" aria-label="GitHub data coverage">{entries.map(([key, value], index) => <motion.li key={key} initial={reduceMotion ? false : { opacity: 0, y: 6 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: reduceMotion ? 0.01 : 0.34, delay: reduceMotion ? 0 : index * 0.035, ease: [0.22, 1, 0.36, 1] }}><span>{key.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)}</span><strong className={`coverage-${value.state}`}>{value.state}</strong></motion.li>)}</ul>
    <div className="analytics-preview"><strong>Explainable rules preview</strong>{[result.analytics?.identity.developerPersonality, result.analytics?.identity.languagePersonality, result.analytics?.identity.developerAward].map((item, index) => <p key={index}>{item?.status === "available" && item.value ? <><motion.b initial={reduceMotion ? false : { opacity: 0, y: 4 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: reduceMotion ? 0.01 : 0.3, delay: reduceMotion ? 0 : index * 0.055, ease: [0.22, 1, 0.36, 1] }}>{item.value.title}</motion.b><motion.span className="analytics-preview__evidence" initial={reduceMotion ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: reduceMotion ? 0.01 : 0.3, delay: reduceMotion ? 0 : index * 0.055 + 0.08 }}> — {item.value.evidence.join(" ")}</motion.span></> : <motion.span initial={reduceMotion ? false : { opacity: 0, y: 4 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: reduceMotion ? 0.01 : 0.3, delay: reduceMotion ? 0 : index * 0.055 }}>Identity label unavailable with the returned data.</motion.span>}</p>)}</div>
    <small>{mock ? "Mock preview data. No GitHub request was made." : result.cache?.hit ? "Served from the five-minute server cache." : "Fresh GitHub request. Results are cached on this server for five minutes."} {!mock && "Only the contribution calendar and public repository metadata/languages were requested."}</small>
    {complete && <a className="button button--primary generation-cta" href={mock ? `/generating?preview=mock&year=${year}` : `/recap?year=${year}`}>Your story is ready — start recap →</a>}
  </RevealSection>;
}
