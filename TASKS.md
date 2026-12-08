# CodeWrapped remaining tasks

Legend: `[x]` complete, `[~]` in progress/partially implemented, `[ ]` remaining, `[blocked]` requires external setup.

## Phase 1 — P0 story and accuracy

- [x] Carry the selected year from the homepage through OAuth, collection, recap, export, refresh, and share creation.
- [x] Show display name/avatar/profile link on the opening slide and in shared recaps.
- [x] Label current-year recaps as year-to-date and use the real end date.
- [x] Replace the averaged 16×16 density graphic with a date-accurate, accessible calendar heatmap.
- [x] Present peak day, active-time buckets, and busiest-month-vs-average as complete story moments.
- [x] Add repository achievement content: new repos, most active, most starred, most forked, and repositories contributed to where supported.
- [x] Enrich the biggest-project story with description, languages, current stars/forks, and link; prevent partial scans from implying a definitive winner.
- [x] Add collaboration and open-source journey stories with external repo/organization counts and notable public contribution links.
- [x] Give first/last commit a dedicated slide with dates, repositories, messages, and coverage qualifications.
- [x] Preserve empty/partial-data behavior and ensure unsupported facts/slides are omitted or clearly qualified.
- [~] Main/shared story keyboard navigation and heatmap keyboard controls are implemented; responsive, reduced-motion, and assistive-technology behavior still need manual review.
- [ ] Define and implement a deliberate collection coverage strategy for repository/activity pagination and language scans; decide whether private/collaborator repositories belong in scope and request only the necessary GitHub permissions.

## Phase 2 — Staging validation and release readiness

- [x] Implement Upstash Redis REST storage for share records/owner indexes and shared rate-limit counters; provider credentials still need to be configured.
- [blocked] Configure staging URL, GitHub OAuth app credentials/callback, encryption key, and Redis REST credentials.
- [ ] Exercise profile lookup → OAuth → collection → recap → refresh → export → share → revoke → disconnect/delete.
- [ ] Resolve live-flow failures and record verified coverage and limitations.
- [ ] Move OAuth bearer-token storage fully server-side, or document and approve an explicit security design decision.
- [ ] Make rate limiting deployment-wide and define fail-open/fail-closed behavior for Redis outages.
- [ ] Add deployment operations checks for required configuration and share-store availability.

## Phase 3 — P1 enhancements

- [ ] Add previous-year comparisons with coverage comparability checks.
- [ ] Expand and visualize Coding DNA dimensions (activity frequency, repository activity, collaboration, time pattern, languages).
- [ ] Add grounded weekday/weekend, repository-creation, and monthly-pattern discoveries where data supports them.
- [ ] Add more explainable awards and expose evidence in the story.
- [ ] Add privacy-conscious product events for generation, completion, generation time, downloads, share creation/visits, and slide drop-off.
- [x] Make refresh/regeneration available consistently from recap and export.

## Phase 4 — P2 community features

- [ ] Design explicit opt-in, privacy/retention rules, and minimum aggregation thresholds for community benchmarks.
- [ ] Implement anonymous aggregated comparisons only after the privacy design is approved.
- [ ] Consider public recap discovery only as a separate explicit opt-in.

## Deferred / not a requirement for the initial release

- [ ] Do not build community percentile rankings without supported, opt-in aggregate data.
- [ ] Repository releases/milestones are optional “when available”; add only after API coverage and story value are defined.
