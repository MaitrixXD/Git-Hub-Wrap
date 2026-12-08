import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { sampleRecap } from "@/shared/fixtures/recap";
import { ProfileConnect } from "@/components/connect/profile-connect";
import { validateGitHubProfileUrl } from "@/server/auth/github-oauth";
import { RevealFooter, RevealHeader, RevealSection } from "@/components/ui/reveal";

export default async function ConnectPage({ searchParams }: { searchParams: Promise<{ profile?: string; error?: string; preview?:string; year?: string }> }) {
  const { profile, error,preview, year: yearParam } = await searchParams;
  const parsedYear = Number(yearParam);
  const year = Number.isInteger(parsedYear) && parsedYear >= 2008 && parsedYear <= new Date().getUTCFullYear() ? parsedYear : new Date().getUTCFullYear();
  const selected = profile ? validateGitHubProfileUrl(`https://github.com/${profile}`) : null;
  const username = selected?.username ?? null;

  return (
    <PageShell>
      <RevealHeader className="workflow-header">
        <div className="workflow-header__inner">
          <Link className="brand" href="/" aria-label="CodeWrapped home"><span className="brand__mark" aria-hidden="true">&lt;/&gt;</span><span>CodeWrapped</span></Link>
          <nav className="workflow-steps" aria-label="Connection steps"><span>01 Profile</span><span aria-hidden="true">→</span><span aria-current="step">02 Connect</span><span aria-hidden="true">→</span><span>03 Your story</span></nav>
        </div>
      </RevealHeader>
      <main className="workflow-main">
        <div className="connect-grid">
          <RevealSection className="connect-intro" aria-labelledby="connect-title">
            <div>
              <p className="eyebrow">PROFILE // ACCOUNT PREVIEW</p>
              <h1 id="connect-title">We found your GitHub.</h1>
              <p className="connect-intro__lead">One quick connection, and we’ll turn your coding activity into your {year} developer story.</p>
            </div>
            <div className="profile-identity">
              <div className="profile-identity__avatar"><img src={`https://github.com/${encodeURIComponent(username ?? "octocat")}.png?size=192`} alt="" /></div>
              <div><div className="profile-identity__name">{preview === "1" ? "Alex Morgan" : username ?? "GitHub profile"}</div><div className="profile-identity__login">@{username ?? "username"}</div><a className="profile-identity__link" href={username ? `https://github.com/${encodeURIComponent(username)}` : "https://github.com"} target="_blank" rel="noreferrer">github.com/{username ?? "username"} ↗</a></div>
            </div>
          </RevealSection>
          <RevealSection className="connect-permissions" aria-labelledby="permissions-title">
            <h2 id="permissions-title">Let’s get the complete picture.</h2>
            <ul className="permission-list"><li>Contribution history from your GitHub calendar.</li><li>Public repository statistics and current language totals.</li><li>Public pull requests, issues, and reviews where available.</li><li>No repository write permission is requested.</li></ul>
            <p className="connect-permissions__explain">CodeWrapped requests GitHub’s <code>read:user</code> scope for identity and contribution data. Repository details and languages are collected from public repositories; private repository metadata and source code are excluded. Some counts may be partial and are labeled in your recap.</p>
            {error && <p className="connect-error" role="alert">{errorMessage(error)}</p>}
            {username ? <ProfileConnect profile={username} year={year} /> : <p className="connect-error" role="alert">Add a valid GitHub profile URL on the homepage before connecting.</p>}
          </RevealSection>
        </div>
      </main>
      <RevealFooter className="workflow-footer"><span>READ-ONLY OAUTH // 2026</span><span>CODEWRAPPED.DEV</span></RevealFooter>
    </PageShell>
  );
}

function errorMessage(error: string) {
  const messages: Record<string, string> = {
    not_configured: "GitHub authorization is not configured yet. Set the server environment variables and try again.",
    invalid_profile: "Enter a valid github.com profile URL to continue.",
    profile_not_found: "We couldn’t find that GitHub profile. Check the username and try again.",
    rate_limited: "GitHub is temporarily limiting requests. Please wait a moment and try again.",
    profile_unavailable: "GitHub could not be reached. Please try again shortly.",
    oauth_failed: "GitHub authorization did not complete. You can try again.",
    cancelled: "GitHub authorization was cancelled. No connection was made.",
    state_invalid: "This authorization request expired or could not be verified. Start again from your profile.",
    identity_mismatch: "The GitHub account you authorized does not match the selected profile.",
    scope_missing: "GitHub did not grant the profile access needed to verify your account.",
  };
  return messages[error] ?? "Something went wrong during GitHub authorization. Please try again.";
}
