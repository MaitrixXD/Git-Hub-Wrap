"use client";

import { FormEvent, useId, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { RevealArticle } from "@/components/ui/reveal";

type PublicProfile = { login: string; name: string | null; avatarUrl: string; profileUrl: string };

const messages: Record<string, string> = {
  invalid_profile_url: "Enter a GitHub profile URL like https://github.com/username.",
  profile_not_found: "We couldn’t find that GitHub profile. Check the URL and try again.",
  rate_limited: "GitHub is temporarily limiting profile lookups. Please try again shortly.",
  profile_unavailable: "We couldn’t reach GitHub. Check your connection and try again.",
};

export function ProfileLookup({ variant = "default" }: { variant?: "default" | "landing" }) {
  const landing = variant === "landing";
  const profileInputId = useId();
  const yearInputId = useId();
  const profileErrorId = useId();
  const profileHintId = useId();
  const currentYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(currentYear);
  const [url, setUrl] = useState("");
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (profile) {
      continueToConnect();
      return;
    }
    setError("");
    setProfile(null);
    setPending(true);
    try {
      const response = await fetch("/api/profiles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profileUrl: url }) });
      const data = await response.json() as { profile?: PublicProfile; error?: string };
      if (!response.ok || !data.profile) {
        setError(messages[data.error ?? ""] ?? "We couldn’t validate that GitHub profile.");
        return;
      }
      setProfile(data.profile);
      continueToConnect(data.profile.login);
    } catch {
      setError("We couldn’t reach CodeWrapped. Please try again.");
    } finally {
      setPending(false);
    }
  }

  function continueToConnect(login = profile?.login) {
    if (!login) return;
    router.push(`/connect?profile=${encodeURIComponent(login)}&year=${year}`);
  }

  return (
    <div className="profile-form-wrap">
      <form className={`profile-form${landing ? " profile-form--landing" : ""}`} onSubmit={submit} noValidate>
        <label className={landing ? "sr-only" : "field__label"} htmlFor={profileInputId}>YOUR GITHUB PROFILE</label>
        <div className="profile-form__row">
          {landing ? <label className="landing-profile-input" htmlFor={profileInputId}>
            <span className="sr-only">GitHub profile URL</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" /></svg>
            <input className="text-input" id={profileInputId} name="profile" type="url" value={url} onChange={(event) => { setUrl(event.target.value); setError(""); setProfile(null); }} placeholder="github.com/yourusername" autoComplete="url" required aria-invalid={Boolean(error)} aria-describedby={error ? profileErrorId : profileHintId} />
          </label> : <input className="text-input" id={profileInputId} name="profile" type="url" value={url} onChange={(event) => { setUrl(event.target.value); setError(""); setProfile(null); }} placeholder="https://github.com/username" autoComplete="url" required aria-invalid={Boolean(error)} aria-describedby={error ? profileErrorId : profileHintId} />}
          <Button type="submit" className={`profile-form__button${landing ? " landing-profile-button" : ""}`} disabled={pending}>{pending ? "Checking…" : landing ? "Generate my recap" : "Find my profile"} <span aria-hidden="true">{landing ? "→" : "↗"}</span></Button>
        </div>
        {!landing && <div className="field" style={{ marginTop: 16 }}>
          <label className="field__label" htmlFor={yearInputId}>RECAP YEAR</label>
          <select className="text-input" id={yearInputId} value={year} onChange={(event) => setYear(Number(event.target.value))}>
            {Array.from({ length: currentYear - 2007 }, (_, index) => currentYear - index).map((option) => <option value={option} key={option}>{option}{option === currentYear ? " (so far)" : ""}</option>)}
          </select>
        </div>}
        {error ? <div><p className="profile-form__error" id={profileErrorId} role="alert">{error}</p><p className="profile-form__hint-link">Check that the URL is a GitHub profile, for example <Link href="https://github.com/octocat" target="_blank" rel="noreferrer">github.com/octocat</Link>.</p></div> : <p className="profile-form__note" id={profileHintId}><span aria-hidden="true">⌑</span> We’ll look up your public profile first.</p>}
        {landing && <p className="landing-profile-connect"><button type="button" onClick={() => document.getElementById(profileInputId)?.focus()}>Connect GitHub</button><span aria-hidden="true">/</span>Connect your account to unlock your complete contribution story.</p>}
      </form>
      {profile && <RevealArticle className="profile-result" aria-live="polite" aria-label="GitHub profile preview">
        <img src={profile.avatarUrl} alt="" width="52" height="52" />
        <div className="profile-result__identity"><strong>{profile.name ?? profile.login}</strong><span>@{profile.login}</span></div>
        <Button type="button" variant="secondary" onClick={() => continueToConnect()}>Continue <span aria-hidden="true">→</span></Button>
      </RevealArticle>}
    </div>
  );
}
