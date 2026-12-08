"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AnalyticsReport } from "@/shared/types/analytics";
import type { GeneratedStory } from "@/shared/types/story";
import type { GitHubCollection } from "@/shared/types/github";
import { PngDownload } from "@/components/story/png-download";
import { RevealSection } from "@/components/ui/reveal";

type Payload = { story: GeneratedStory; analytics: AnalyticsReport; data: GitHubCollection };
type ExportFormat = "portrait" | "landscape" | "story";
type ShareLink = { id: string; year: number; createdAt: string; expiresAt: string | null; expired: boolean; url: string };

export function StoryExport({ year, refresh = false }: { year: number; refresh?: boolean }) {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [error, setError] = useState("");
  const [share, setShare] = useState("");
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);
  const [shareListError, setShareListError] = useState("");
  const [expiryDays, setExpiryDays] = useState<7 | 30 | null>(30);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [accountResult, setAccountResult] = useState<"disconnected" | "deleted" | null>(null);
  const [githubRevoked, setGithubRevoked] = useState<boolean | null>(null);
  const [format, setFormat] = useState<ExportFormat>("portrait");

  async function loadShareLinks() {
    try {
      const response = await fetch("/api/shares", { cache: "no-store" });
      const body = await response.json() as { shares?: ShareLink[]; message?: string };
      if (!response.ok) throw new Error(body.message || "Could not load saved share links.");
      setShareLinks(body.shares ?? []);
      setShareListError("");
    } catch (reason) {
      setShareListError(reason instanceof Error ? reason.message : "Could not load saved share links.");
    }
  }

  useEffect(() => { void loadShareLinks(); }, []);

  useEffect(() => {
    let live = true;
    fetch(`/api/github/collection?year=${year}${refresh ? "&refresh=1" : ""}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Connect GitHub to view your recap.");
        if (live) setPayload(body as Payload);
      })
      .catch((reason: unknown) => live && setError(reason instanceof Error ? reason.message : "Could not load your recap."));
    return () => { live = false; };
  }, [year, refresh]);

  async function createShare() {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: payload?.story.year, expiryDays }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not create share link.");
      setShare(body.url);
      setNotice("Share link created. Anyone with this link can view the recap.");
      await loadShareLinks();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Could not create share link.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(share);
      setNotice("Link copied to clipboard.");
    } catch {
      setNotice("Copy was blocked by this browser. Select and copy the link above.");
    }
  }

  async function shareRecap() {
    if (!share) return;
    if (!navigator.share) {
      setNotice("Native sharing is unavailable here. Copy the link instead.");
      return;
    }
    try {
      await navigator.share({ title: `${payload?.data.profile.login}'s CodeWrapped recap`, text: `See my ${payload?.story.year} year in code.`, url: share });
      setNotice("Share sheet opened.");
    } catch (reason) {
      if (reason instanceof Error && reason.name !== "AbortError") setNotice("Could not open the share sheet. Copy the link instead.");
    }
  }

  async function revoke(id = share.split("/").pop() ?? "") {
    setBusy(true);
    try {
      const response = await fetch(`/api/shares/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not revoke this link.");
      if (share.endsWith(`/${id}`)) setShare("");
      setNotice("Share link revoked.");
      await loadShareLinks();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Could not revoke this link.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    if (!window.confirm("Disconnect GitHub? Existing share links will remain public. If you want to remove links and cached recap data, choose Delete my data instead.")) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/auth/disconnect", { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not disconnect GitHub.");
      setGithubRevoked(Boolean(body.githubRevoked));
      setAccountResult("disconnected");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Could not disconnect GitHub.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteData() {
    if (!window.confirm("Delete your CodeWrapped data? This permanently deletes every share link and clears cached recap data, then disconnects GitHub. This cannot be undone.")) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/auth/delete-data", { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not delete your CodeWrapped data.");
      setGithubRevoked(Boolean(body.githubRevoked));
      setAccountResult("deleted");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Could not delete your CodeWrapped data.");
    } finally {
      setBusy(false);
    }
  }

  if (accountResult) return <main className="error-state"><h1>{accountResult === "deleted" ? "Your CodeWrapped data was deleted." : "GitHub was disconnected."}</h1><p>{githubRevoked ? "GitHub authorization was revoked and the local session was cleared." : "The local session was cleared, but GitHub authorization could not be confirmed as revoked. You can revoke it in GitHub settings."}</p>{!githubRevoked && <a className="button button--secondary" href="https://github.com/settings/applications" target="_blank" rel="noreferrer">Open GitHub application settings ↗</a>}<Link className="button button--primary" href="/">Return home</Link></main>;

  if (error) return <main className="error-state"><h1>Let’s connect your GitHub</h1><p>{error}</p><Link className="button button--primary" href="/">Connect profile</Link></main>;
  if (!payload) return <main className="error-state" role="status"><p>Preparing your year in review…</p></main>;

  const eligible = payload.story.slides.filter((slide) => slide.displayEligibility.eligible);
  const contributionCount = payload.analytics.metrics.totalContributions.value;
  const streak = payload.analytics.metrics.longestStreak.value;
  const languages = payload.analytics.metrics.topLanguages.value;
  const biggest = payload.analytics.metrics.biggestRepository.value;
  const personality = payload.analytics.identity.developerPersonality.value;
  const award = payload.analytics.identity.developerAward.value;
  const heat = payload.data.contributions.days.slice(-112);
  const posterMetrics: Array<[string, string]> = [
    ["LONGEST STREAK", streak ? `${streak.days} days` : "Unavailable"],
    ["TOP LANGUAGE", languages?.[0]?.name ?? "Unavailable"],
    ["DEVELOPER PERSONALITY", personality?.title ?? "Unavailable"],
    [payload.analytics.metrics.biggestRepository.coverage === "complete" ? "BIGGEST PROJECT" : "OBSERVED PROJECT", biggest?.repositoryFullName ?? "Unavailable"],
  ];

  return <main>
    <div className="poster-export">
      <RevealSection className="poster-export__actions">
        <p className="eyebrow">COLLECTIBLE EDITION // {payload.story.year}</p>
        <h1>Your year.<br/>Your code.<br/><span className="accent-lime">Your story.</span></h1>
        <p>Your {payload.story.year}{payload.story.year === new Date().getUTCFullYear() ? " so far" : ""} developer recap is ready.</p>
        <div className="export-actions">
          <PngDownload targetId="live-poster" filename={`codewrapped-${payload.story.year}-${format}.png`} label="Download recap" format={format}/>
          <div className="export-format" role="radiogroup" aria-label="Export format">
            {([['landscape','Landscape social card','1200 × 630'],['portrait','Portrait social poster','1080 × 1350'],['story','Vertical story format','1080 × 1920']] as const).map(([value,label,size]) => <button key={value} type="button" role="radio" aria-checked={format===value} onClick={() => setFormat(value)}><span>{label}</span><small>{size}</small></button>)}
          </div>
          {!share && <button className="button button--secondary" onClick={createShare} disabled={busy}>{busy ? "Creating link…" : "Create share link"}</button>}
          {!share && <label className="share-expiry">Link expiry
            <select className="text-input" value={expiryDays ?? "never"} onChange={(event) => setExpiryDays(event.target.value === "never" ? null : Number(event.target.value) as 7 | 30)}>
              <option value={7}>7 days</option><option value={30}>30 days</option><option value="never">Never</option>
            </select>
          </label>}
          <Link className="button button--secondary" href={`/recap?year=${payload.story.year}&refresh=1`}>Refresh GitHub data</Link>
          <Link className="button button--quiet" href={`/recap?year=${payload.story.year}`}>Replay story</Link>
        </div>
        <section className="share-panel" aria-labelledby="share-title">
          <h2 id="share-title">Share recap</h2>
          <p>Create a public, read-only story page at this site’s <code>/share/…</code> address. Anyone with the link can view the recap until it expires or you revoke it.</p>
          {share ? <>
            <label htmlFor="share-url">Your public share link</label>
            <input id="share-url" className="text-input" readOnly value={share}/>
            <div className="share-panel__actions">
              <a className="button button--secondary" href={share} target="_blank" rel="noreferrer">Open shared story ↗</a>
              <button className="button button--secondary" onClick={copy}>Copy link</button>
              <button className="button button--secondary" onClick={shareRecap}>Share recap</button>
              <button className="button button--quiet" onClick={() => void revoke()} disabled={busy}>{busy ? "Revoking…" : "Revoke"}</button>
            </div>
          </> : <p>The recap stays private until you create a share link.</p>}
          {notice && <p role="status">{notice}</p>}
          <section className="saved-shares" aria-labelledby="saved-shares-title">
            <h3 id="saved-shares-title">Saved share links</h3>
            {shareListError ? <p role="status">{shareListError}</p> : shareLinks.length ? shareLinks.map((item) => <article key={item.id}>
              <div><a href={item.url} target="_blank" rel="noreferrer">{item.year} recap ↗</a><small>{item.expired ? "Expired" : item.expiresAt ? `Expires ${new Date(item.expiresAt).toLocaleDateString()}` : "No expiry"}</small></div>
              <button className="button button--quiet" onClick={() => revoke(item.id)} disabled={busy || item.expired}>{item.expired ? "Expired" : "Revoke"}</button>
            </article>) : <p>No share links created yet.</p>}
          </section>
          <details className="account-data-controls">
            <summary>GitHub connection &amp; data</summary>
            <p>Disconnecting clears this browser’s session and cached recap. Deleting data also removes every share link for this account.</p>
            <div className="share-panel__actions">
              <button className="button button--quiet" onClick={disconnect} disabled={busy}>{busy ? "Working…" : "Disconnect GitHub"}</button>
              <button className="button button--quiet" onClick={deleteData} disabled={busy}>{busy ? "Working…" : "Delete my data"}</button>
            </div>
          </details>
        </section>
      </RevealSection>

      <article className="poster-export__poster" id="live-poster" aria-label="Your CodeWrapped recap poster">
        <div className="poster-export__header">
          <div><span className="poster-export__brand">CODEWRAPPED // {payload.story.year}{payload.story.year === new Date().getUTCFullYear() ? " SO FAR" : ""}</span><span className="poster-export__handle">@{payload.data.profile.login}</span></div>
          <img crossOrigin="anonymous" src={payload.data.profile.avatarUrl} alt=""/>
        </div>
        <div className="poster-export__hero">
          <div><strong>{formatMetric(contributionCount)}</strong><span>TOTAL CONTRIBUTIONS</span></div>
          <div className="poster-export__heatmap" aria-label="Contribution activity">{heat.slice(-30).map((day,index) => <i key={index} style={{opacity:day.count ? Math.min(.25+day.count/8,.95) : .12}}/>)}</div>
        </div>
        <div className="poster-export__metrics">{posterMetrics.map(([label,value]) => <div className="poster-export__metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        <div className="poster-export__signature"><span><small>YOUR {payload.story.year} AWARD</small><strong>{award?.title ?? "Unavailable"}</strong></span><span>CODEWRAPPED.DEV</span></div>
      </article>
    </div>
    <RevealSection className="story-collection">
      <p className="eyebrow">YOUR STORY SLIDES <span>// PNG DOWNLOADS</span></p>
      <div className="story-collection__items">{eligible.map((slide,index) => <article className="story-collection__item" key={slide.id}><span>{String(index+1).padStart(2,"0")}</span><span>{slide.headline}</span><PngDownload slide={slide} year={payload.story.year} slideIndex={index} slideCount={eligible.length} filename={`codewrapped-${payload.story.year}-${slide.id}.png`} label="Download PNG"/></article>)}</div>
    </RevealSection>
  </main>;
}

function formatMetric(value: unknown) { return value === null || value === undefined ? "Unavailable" : typeof value === "number" ? value.toLocaleString() : String(value); }
