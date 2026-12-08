# CodeWrapped implementation plan

This plan maps the PRD and current code to the remaining work. The implementation stays incremental: finish the first-release story and data contract, validate a staging flow, then deliver the planned P1 enhancements. Community benchmarking remains P2.

## Current state

- Selected recap year: implemented through profile selection, encrypted OAuth state, collection, recap, refresh, export, and share creation. TypeScript typecheck passed after this change.
- Code-side P0 story work: implemented profile identity, year-to-date labeling, date-accurate heatmap, peak/time/month insights, repository achievements, collaboration/open-source slides, commit bookends, partial-data qualifications, share expiry/list/revocation management, and refresh from recap/export. TypeScript typecheck passes; visual/accessibility review remains.
- Local release state: code-side P0 items are implemented. Staging/live-flow work and the planned P1/P2 features remain open; see [TASKS.md](TASKS.md) for the execution checklist.
- Core foundation exists: GitHub OAuth, profile lookup, collection, analytics, story playback, PNG downloads, share creation/revocation, disconnect, and data deletion.
- Live OAuth, collection, export, and share-link flow has not been exercised against staging credentials.
- Collection is explicitly bounded to public owned repositories and limited repository/activity pages. These limits must remain visible in metric coverage unless collection is expanded.

## Phase 1 — Close P0 story and accuracy gaps

1. **Story identity and year context**
   - Carry display name, avatar, profile URL, and selected-year context into the opening slide and shared recap.
   - Label the current year as year-to-date and use the actual end date in the recap.
2. **Contribution story**
   - Replace the averaged density matrix with a date-accurate full-year calendar heatmap.
   - Add accessible date/count details on hover and keyboard focus.
   - Present peak day and commit-time distribution as readable, separate story moments; keep time claims scoped to observed commit timestamps and timezone.
   - Surface the busiest-month comparison with its average.
3. **Project and repository achievements**
   - Add story content for the measured biggest repository, most-starred repository, new repositories, and most-forked repository where available.
   - Include repository metadata already collected (description, language, current stars/forks, and link).
   - Suppress unsupported “winner” claims when coverage is partial; label observed lower bounds.
4. **Collaboration and open source**
   - Add separate collaboration and open-source journey slides using observed PR, merged PR, issue, review, external repository, and organization data.
   - Show notable public contribution links from collected search results. Never infer activity from repository ownership alone.
5. **First/last commits and discoveries**
   - Give first/last commits their own composition with dates, repositories, public messages, and coverage qualifiers.
   - Expand discoveries only where a rule can be computed from collected data.
6. **Acceptance coverage**
   - Keep missing/partial metric handling, empty-year states, revoked-share behavior, reduced-motion styling, responsive layout, keyboard controls, and accessible controls aligned with the PRD.
7. **Collection coverage**
   - Replace fixed page/repository caps with a documented rate-aware strategy and expose coverage bounds in the recap.
   - Decide whether private and collaborator repositories are in scope; if so, update the OAuth permission request and privacy copy deliberately.

## Phase 2 — Staging and production readiness

1. Configure a staging URL with HTTPS, GitHub OAuth callback, encryption key, durable share storage, and deployment-wide rate limits.
2. Exercise profile lookup → OAuth/cancellation → live collection → recap → refresh → card/slide PNG → share link → revoke → disconnect/delete.
3. Fix issues found in the live flow and record the tested coverage/limitations.
4. Review token handling against the PRD requirement to keep OAuth tokens server-side. Current code encrypts the session payload into an HttpOnly cookie; it is protected from frontend JavaScript but remains client-stored ciphertext.
5. Add operational checks for external storage outages and rate-limit behavior. Do not silently rely on process-local production limits.

## Phase 3 — P1 experience enhancements

1. Previous-year comparisons for contribution activity, repository count, language diversity, PR activity, and consistency, only when both years have comparable coverage.
2. Expand Coding DNA to the specified dimensions and render actual metric values instead of a decorative-only graphic.
3. Add richer rule-based awards and grounded discoveries (for example weekday/weekend or repository-creation patterns) when the inputs support them.
4. Add lightweight product analytics for generation success/time, completion, downloads, share creation/visits, and slide drop-off without unnecessary personal data.
5. Support refresh/regeneration consistently from recap and export.

## Phase 4 — P2 community features

- Only after opt-in, privacy design, aggregation thresholds, and a data-retention model are defined: anonymous community benchmarks and public recap discovery.

## External inputs needed for staging

No credentials are needed for the local code work. Staging validation requires the operator to configure these values in the deployment secret store (or a private local `.env.local` for local validation):

- `NEXT_PUBLIC_APP_URL` set to the staging origin.
- `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` for an OAuth app whose callback is `<staging-origin>/api/auth/github/callback`.
- `TOKEN_ENCRYPTION_KEY`, generated as a private 32-byte base64url value.
- `SHARE_KV_REST_API_URL` and `SHARE_KV_REST_API_TOKEN` for durable share storage and shared rate limits.
- A GitHub account authorized to run the end-to-end staging flow.

Never paste secrets into chat or commit them. Configure them through the deployment's protected environment-variable settings.
