"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type PublicProfile = { login: string; name: string | null; avatarUrl: string; profileUrl: string };

const messages: Record<string, string> = {
  invalid_profile_url: "Enter a GitHub profile URL like https://github.com/username.",
  profile_not_found: "We couldn’t find that GitHub profile. Check the URL and try again.",
  rate_limited: "GitHub is temporarily limiting profile lookups. Please try again shortly.",
  profile_unavailable: "We couldn’t reach GitHub. Check your connection and try again.",
};

export function ProfileLookup() {
  const currentYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(currentYear);
  const [url, setUrl] = useState("");
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    } catch {
      setError("We couldn’t reach CodeWrapped. Please try again.");
    } finally {
      setPending(false);
    }
  }

  function continueToConnect() {
    if (!profile) return;
    router.push(`/connect?profile=${encodeURIComponent(profile.login)}&year=${year}`);
  }

  return (
    <div className="profile-form-wrap">
      <form className="profile-form" onSubmit={submit} noValidate>
        <label className="field__label" htmlFor="profile-url">YOUR GITHUB PROFILE</label>
        <div className="profile-form__row">
          <input className="text-input" id="profile-url" name="profile" type="url" value={url} onChange={(event) => { setUrl(event.target.value); setError(""); setProfile(null); }} placeholder="https://github.com/username" autoComplete="url" required aria-invalid={Boolean(error)} aria-describedby={error ? "profile-error" : "profile-hint"} />
          <Button type="submit" className="profile-form__button" disabled={pending}>{pending ? "Checking…" : "Find my profile"} <span aria-hidden="true">↗</span></Button>
        </div>
        <div className="field" style={{ marginTop: 16 }}>
          <label className="field__label" htmlFor="recap-year">RECAP YEAR</label>
          <select className="text-input" id="recap-year" value={year} onChange={(event) => setYear(Number(event.target.value))}>
            {Array.from({ length: currentYear - 2007 }, (_, index) => currentYear - index).map((option) => <option value={option} key={option}>{option}{option === currentYear ? " (so far)" : ""}</option>)}
          </select>
        </div>
        {error ? <div><p className="profile-form__error" id="profile-error" role="alert">{error}</p><p className="profile-form__hint-link">Check that the URL is a GitHub profile, for example <Link href="https://github.com/octocat" target="_blank" rel="noreferrer">github.com/octocat</Link>.</p></div> : <p className="profile-form__note" id="profile-hint"><span aria-hidden="true">⌑</span> We’ll look up your public profile first.</p>}
      </form>
      {profile && <section className="profile-result" aria-live="polite" aria-label="GitHub profile preview">
        <img src={profile.avatarUrl} alt="" width="52" height="52" />
        <div className="profile-result__identity"><strong>{profile.name ?? profile.login}</strong><span>@{profile.login}</span></div>
        <Button type="button" variant="secondary" onClick={continueToConnect}>Continue <span aria-hidden="true">→</span></Button>
      </section>}
    </div>
  );
}
