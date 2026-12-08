"use client";

import { useEffect, useState } from "react";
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

export function CollectionStatus({ year }: { year: number }) {
  const [result, setResult] = useState<CollectionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/github/collection?year=${year}`, { cache: "no-store" })
      .then(async (response) => ({ response, body: await response.json() as CollectionResponse }))
      .then(({ response, body }) => { if (live) { setResult(response.ok ? body : { ...body, error: body.error ?? "github_unavailable" }); setComplete(response.ok); } })
      .catch(() => { if (live) setResult({ error: "github_unavailable", message: "We couldn’t reach GitHub. Please try again." }); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [year]);

  if (loading) return <div className="collection-status" role="status"><span className="collection-status__spinner" aria-hidden="true" /> Gathering contribution and repository data from GitHub…</div>;
  if (!result) return null;
  if (result.error) return <div className="collection-error" role="alert"><strong>Collection paused.</strong><span>{result.message}</span>{result.retryAt && <time dateTime={result.retryAt}>Retry after {new Date(result.retryAt).toLocaleString()}</time>}<button className="button button--secondary" onClick={() => window.location.reload()}>Try again</button></div>;

  const entries = Object.entries(result.data?.coverage ?? {});
  const partialCount = entries.filter(([, value]) => value.state !== "complete").length;
  return <RevealSection className="collection-status collection-status--done" aria-live="polite">
    <div><strong>GitHub data collected for {result.data?.year}.</strong><span>{partialCount ? `${partialCount} data categories are partial or unavailable and will be labeled that way.` : "All requested data categories returned."}</span></div>
    <ul className="coverage-list" aria-label="GitHub data coverage">{entries.map(([key, value]) => <li key={key}><span>{key.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)}</span><strong className={`coverage-${value.state}`}>{value.state}</strong></li>)}</ul>
    <div className="analytics-preview"><strong>Explainable rules preview</strong>{[result.analytics?.identity.developerPersonality, result.analytics?.identity.languagePersonality, result.analytics?.identity.developerAward].map((item, index) => <p key={index}>{item?.status === "available" && item.value ? <><b>{item.value.title}</b> — {item.value.evidence.join(" ")}</> : "Identity label unavailable with the returned data."}</p>)}</div>
    <small>{result.cache?.hit ? "Served from the five-minute server cache." : "Fresh GitHub request. Results are cached on this server for five minutes."} Only the contribution calendar and public repository metadata/languages were requested.</small>
    {complete && <a className="button button--primary" href={`/recap?year=${year}`}>Your story is ready — start recap →</a>}
  </RevealSection>;
}
