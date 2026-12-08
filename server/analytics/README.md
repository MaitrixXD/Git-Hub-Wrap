# Analytics calculation contract

Analytics is calculated from the normalized `GitHubCollection`; calculation modules do not call GitHub or read session state. Each metric reports its source, definition, coverage status, and calculation version (`1.0.0`). A non-null value with partial coverage means an observed result or lower bound, not a complete account-wide total.

| Metric | Source and calculation | Coverage limitations |
|---|---|---|
| Total contributions | GraphQL `contributionCalendar.totalContributions`. Category totals are not added because GitHub categories can overlap. | The selected year calendar; private contribution visibility depends on GitHub and the approved `read:user` scope. |
| Daily contributions, active dates, longest streak, active month, peak day | GraphQL contribution calendar. Streaks require consecutive UTC dates with positive counts; ties choose earliest date. Month total is compared with full-year total / 12. Peak-day ties choose earliest date. | Partial calendars yield partial, lower-bound results. |
| Commit time distribution; first and last commit; repository commit ranking | REST author-filtered commits, grouped across returned public owned repositories. Time buckets use the requested timezone, default UTC. | Scan is capped at 20 repos and 2 pages per repo. It cannot include all external/private/collaborator repositories; any output is a lower bound and its provenance says so. Timestamps are not hours worked. |
| Languages | REST `/repos/{owner}/{repo}/languages`; sum byte counts and divide by included bytes. | Current snapshot for up to 30 non-fork, non-archived public owned repositories, not selected-year authored code. |
| Biggest repository | Repository with the highest observed user-filtered commit count; ties by full name. | Only a reliable exact winner with complete coverage. Current collector normally marks this partial due bounded scope. |
| Most-starred repository | Highest current `stargazers_count`; ties by full name. | Public owned repositories returned only; a generation-time snapshot, not stars gained during year. |
| New repositories | Count visible public owned repositories whose REST `created_at` falls within the selected UTC year. | Private and collaborator-owned repositories are excluded; `totalRepositoryContributions` is not used because it counts repositories contributed to, not repositories created. |
| PRs/issues/merged PRs | GitHub Search Issues endpoint filtered by author and date; merged count uses merge date. | Up to 300 result objects per query; GitHub Search has a 1,000-result cap. Search counts and returned objects can have different coverage. Private visibility is not requested. |
| PR reviews | GraphQL `totalPullRequestReviewContributions`. | A GitHub contribution category total only; individual review records and repository names are not collected. |
| Open source and collaboration | Derived from PR/issues/search results and GraphQL review total; external repos are distinct returned repositories not owned by the login. | Search caps and unavailable activity categories propagate partial coverage. Distinct external repository count is an observed lower bound. |
| First/last contribution date | Earliest and latest returned calendar dates with a positive contribution count. | Partial calendar bounds are observed dates, not guaranteed account-wide endpoints. |
| Coding DNA | Feature vector: active returned date share, observed commit / GitHub total contribution ratio, and top current language byte share. | Null dimensions are retained; no imputation. Partial coverage is surfaced. |
| Personalities and awards | Deterministic rule IDs and evidence are in `rules.ts`. | Descriptive classifications, not psychological assessments; partial evidence is marked. |

## GitHub collection boundaries

OAuth requests only `read:user`; it does not request repository write access or the broad `repo` scope. The collector uses GraphQL for contribution data and REST for public repository metadata, languages, commits, and Search Issues results. REST `Link` pagination URLs are constrained to the expected API origin and resource path. Rate-limit responses become typed errors with retry timestamps; partial collection failures retain the successful categories and their coverage notes.

The access token is stored only in an authenticated-encrypted HttpOnly cookie; the browser receives ciphertext, never a plaintext token. Signing and encryption keys are derived separately from `TOKEN_ENCRYPTION_KEY`. The collection cache remains process-local and only affects cache hit rate, not session validity. OAuth credentials are required to test real accounts. Authenticated collection has not been live-tested in this environment.

## Story contract

`server/story/generate.ts` only narrates values present in the typed analytics report. Slides carry source metric objects (including coverage and definition), visualization data, and an explicit eligibility flag. An unavailable metric does not produce a numeric story claim. The module generates data only; it does not render or play slides.
