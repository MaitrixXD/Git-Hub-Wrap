import "server-only";
import type { AnalyticsReport, CollaborationValue, CommitTimeDistribution, FirstLastCommitValue, MetricAvailability, NewRepositoryValue, OpenSourceImpactValue, RepositoryActivityValue } from "@/shared/types/analytics";
import type { CoverageItem, GitHubCollection, NormalizedActivityItem, NormalizedCommit } from "@/shared/types/github";

const VERSION = "1.0.0" as const;

function makeMetric<T>(value: T | null, coverage: CoverageItem, definition: string): MetricAvailability<T> {
  return { status: value === null ? "unavailable" : "available", value, source: coverage.state === "unavailable" ? null : coverage.source, coverage: coverage.state, definition, calculationVersion: VERSION, note: coverage.note };
}

function externalRepoCount(items: NormalizedActivityItem[], login: string) {
  return new Set(items.filter((item) => item.repositoryFullName.split("/")[0]?.toLowerCase() !== login.toLowerCase()).map((item) => item.repositoryFullName.toLowerCase())).size;
}

function summarizeCommit(commit: NormalizedCommit) {
  return { sha: commit.sha, repositoryFullName: commit.repositoryFullName, repositoryUrl: commit.repositoryUrl, url: commit.url, authoredAt: commit.authoredAt, message: commit.message };
}

export function commitMetrics(collection: GitHubCollection, timezone = "UTC") {
  const coverage = collection.activity.commits.coverage;
  const commits = [...collection.activity.commits.items].sort((a, b) => a.authoredAt.localeCompare(b.authoredAt) || a.sha.localeCompare(b.sha));
  const byRepository = new Map<string, { repositoryFullName: string; repositoryUrl: string; authoredCommitsObserved: number }>();
  for (const commit of commits) {
    const current = byRepository.get(commit.repositoryFullName) ?? { repositoryFullName: commit.repositoryFullName, repositoryUrl: commit.repositoryUrl, authoredCommitsObserved: 0 };
    current.authoredCommitsObserved += 1;
    byRepository.set(commit.repositoryFullName, current);
  }
  const ranked = Array.from(byRepository.values()).map((item) => {
    const repository = collection.repositories.find((candidate) => candidate.fullName.toLowerCase() === item.repositoryFullName.toLowerCase());
    return { ...item, description: repository?.description ?? null, primaryLanguage: repository?.primaryLanguage ?? null, stars: repository?.stars, forks: repository?.forks };
  }).sort((a, b) => b.authoredCommitsObserved - a.authoredCommitsObserved || a.repositoryFullName.localeCompare(b.repositoryFullName));
  const firstLast: FirstLastCommitValue | null = commits.length ? { first: summarizeCommit(commits[0]), last: summarizeCommit(commits[commits.length - 1]) } : null;
  let timeDistribution: CommitTimeDistribution | null = null;
  if (commits.length) {
    try {
      const counts = [0, 0, 0, 0];
      const formatter = new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour: "2-digit", hourCycle: "h23" });
      for (const commit of commits) {
        const hour = Number(formatter.formatToParts(new Date(commit.authoredAt)).find((part) => part.type === "hour")?.value);
        if (!Number.isInteger(hour) || hour < 0 || hour > 23) continue;
        if (hour >= 5 && hour < 9) counts[0] += 1;
        else if (hour >= 9 && hour < 17) counts[1] += 1;
        else if (hour >= 17 && hour < 22) counts[2] += 1;
        else counts[3] += 1;
      }
      const definitions = [
        { id: "early_bird" as const, label: "Early Bird (05:00–08:59)" },
        { id: "daytime" as const, label: "Daytime Developer (09:00–16:59)" },
        { id: "evening" as const, label: "Evening Builder (17:00–21:59)" },
        { id: "night_owl" as const, label: "Night Owl (22:00–04:59)" },
      ];
      const total = counts.reduce((sum, count) => sum + count, 0);
      const buckets = definitions.map((entry, index) => ({ ...entry, count: counts[index], share: total ? counts[index] / total : 0 }));
      const dominant = buckets.reduce((best, item) => item.count > best.count ? item : best, buckets[0]);
      timeDistribution = { timezone, totalCommits: total, buckets, dominantWindow: total ? dominant.id : null };
    } catch {
      timeDistribution = null;
    }
  }
  return {
    authoredCommitCount: makeMetric(collection.activity.commits.total, coverage, "GitHub REST search count for authored commits in the selected year; bounded scans are partial lower bounds."),
    repositoryActivityRankedByYear: makeMetric(ranked.length ? ranked : null, coverage, "Group returned REST authored commits by repository; count commit records actually fetched. Bounded repository/page scans can make this a partial lower bound."),
    biggestRepository: makeMetric(ranked[0] ?? null, coverage, "Repository with the most observed user-filtered commits in the selected year. This only identifies an exact winner when commit scan coverage is complete."),
    activeTimeWindow: makeMetric(timeDistribution, coverage, "Bucket fetched commit author timestamps in the selected timezone: 05–09 early, 09–17 daytime, 17–22 evening, 22–05 night. These are commit timestamps, not hours worked."),
    firstLastCommit: makeMetric(firstLast, coverage, "Earliest and latest commit author dates among fetched records. With partial coverage these are observed bounds, not guaranteed year endpoints."),
  };
}

export function contributionDateBounds(collection: GitHubCollection) {
  const coverage = collection.coverage.contributions;
  const active = collection.contributions.days.filter((day) => day.count > 0).map((day) => day.date).sort();
  const value = active.length ? { first: active[0], last: active[active.length - 1] } : null;
  return { firstLastContributionDates: makeMetric(value, coverage, "First and last dates in the returned contribution calendar with daily contributionCount greater than zero.") };
}

export function repositoryActivityMetrics(collection: GitHubCollection) {
  const metric = makeMetric(collection.activity.newRepositories.total, collection.activity.newRepositories.coverage, "Count visible public-owned repositories whose REST created_at timestamp falls inside the selected UTC year. This is not GitHub's repository contribution count." );
  const first = [...collection.activity.newRepositories.repositories].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.fullName.localeCompare(b.fullName))[0];
  const firstRepository = first ? { name: first.fullName, url: first.url, description: first.description, createdAt: first.createdAt } : null;
  return {
    newRepositoryCount: metric,
    firstNewRepository: makeMetric<NewRepositoryValue>(firstRepository, collection.activity.newRepositories.coverage, "Earliest visible public-owned repository creation date in the selected UTC year; repository listing coverage applies."),
  };
}

export function codingDnaMetrics(collection: GitHubCollection) {
  const contributionDays = collection.contributions.days;
  const activeDays = contributionDays.filter((day) => day.count > 0).length;
  const totalDays = contributionDays.length;
  const totalCommits = collection.activity.commits.total;
  const totalContributions = collection.contributions.total;
  const languageShare = collection.languageTotals[0]?.share ?? null;
  const byRepository = new Map<string, number>();
  for (const commit of collection.activity.commits.items) byRepository.set(commit.repositoryFullName, (byRepository.get(commit.repositoryFullName) ?? 0) + 1);
  const topRepositoryCommits = Math.max(0, ...byRepository.values());
  const repoFocus = totalCommits && totalCommits > 0 ? Math.min(1, topRepositoryCommits / totalCommits) : null;
  const activityItems = [...collection.activity.pullRequests.items, ...collection.activity.issues.items, ...collection.activity.mergedPullRequests.items];
  const externalRepositories = new Set(activityItems.filter((item) => item.repositoryFullName.split("/")[0]?.toLowerCase() !== collection.profile.login.toLowerCase()).map((item) => item.repositoryFullName.toLowerCase())).size;
  const collaborationKnown = [collection.activity.pullRequests, collection.activity.issues, collection.activity.mergedPullRequests].some((item) => item.coverage.state !== "unavailable");
  const collaborationShare = collaborationKnown ? externalRepositories / Math.max(1, externalRepositories + collection.repositories.length) : null;
  const timeBuckets = collection.activity.commits.items.reduce((buckets, commit) => {
    const hour = new Date(commit.authoredAt).getUTCHours();
    const slot = hour >= 5 && hour < 9 ? 0 : hour >= 9 && hour < 17 ? 1 : hour >= 17 && hour < 22 ? 2 : 3;
    buckets[slot] += 1;
    return buckets;
  }, [0, 0, 0, 0]);
  const timeShare = totalCommits && totalCommits > 0 ? Math.max(...timeBuckets) / timeBuckets.reduce((sum, value) => sum + value, 0) : null;
  const coverage = mergeCoverage([collection.coverage.contributions, collection.coverage.languages, collection.coverage.repositories, collection.activity.commits.coverage, collection.activity.pullRequests.coverage, collection.activity.issues.coverage]);
  const dimensions = [
    { id: "consistency", label: "Consistency", value: totalDays ? activeDays / totalDays : null, sourceMetric: "contributionDays", interpretation: "Share of returned calendar dates with at least one contribution." },
    { id: "repository-focus", label: "Repository focus", value: repoFocus, sourceMetric: "observedCommitsInTopRepository / observedAuthoredCommits", interpretation: "Share of observed authored commits in the repository with the most observed commit records." },
    { id: "collaboration", label: "External collaboration", value: collaborationShare, sourceMetric: "externalRepositories / (externalRepositories + visibleOwnedRepositories)", interpretation: "Share of visible repository relationships classified as external from public PR/issue search and the public owned-repository list." },
    { id: "commit-time", label: "Commit-time pattern", value: timeShare, sourceMetric: "largestObservedCommitTimeBucket / observedAuthoredCommits", interpretation: "Share of fetched authored commit timestamps in the most common UTC time bucket; not hours worked." },
    { id: "language-specialization", label: "Language specialization", value: languageShare, sourceMetric: "topLanguages[0].share", interpretation: "Share of current included repository language bytes held by the leading language." },
  ];
  return { codingDna: makeMetric(dimensions.some((item) => item.value !== null) ? { dimensions } : null, coverage, "A descriptive feature vector derived from contribution frequency, repository activity, collaboration, commit timing, and current language distribution; null dimensions remain unavailable and are not imputed.") };
}

export function openSourceMetrics(collection: GitHubCollection) {
  const pr = collection.activity.pullRequests;
  const issues = collection.activity.issues;
  const merged = collection.activity.mergedPullRequests;
  const externalRepos = new Set([...pr.items, ...issues.items, ...merged.items].filter((item) => item.repositoryFullName.split("/")[0]?.toLowerCase() !== collection.profile.login.toLowerCase()).map((item) => item.repositoryFullName.toLowerCase()));
  const externalItems = [...pr.items, ...issues.items, ...merged.items].filter((item) => item.repositoryFullName.split("/")[0]?.toLowerCase() !== collection.profile.login.toLowerCase());
  const repositoryMap = new Map<string, { fullName: string; url: string; notableItems: Array<{ title: string; url: string; kind: "pull_request" | "issue"; merged: boolean; number?: number; status?: "open" | "merged" | "closed" }> }>();
  for (const item of externalItems) {
    const key = item.repositoryFullName.toLowerCase();
    const repository = repositoryMap.get(key) ?? { fullName: item.repositoryFullName, url: item.repositoryUrl, notableItems: [] };
    if (!repository.notableItems.some((entry) => entry.url === item.url) && repository.notableItems.length < 3) repository.notableItems.push({ title: item.title, url: item.url, kind: item.kind, merged: item.merged, number: item.number, status: item.kind === "pull_request" ? item.merged ? "merged" : item.closedAt ? "closed" : "open" : undefined });
    repositoryMap.set(key, repository);
  }
  const externalRepositories = Array.from(repositoryMap.values()).sort((a, b) => a.fullName.localeCompare(b.fullName));
  if (pr.total === null && issues.total === null && merged.total === null) {
    const unavailableCoverage = mergeCoverage([pr.coverage, issues.coverage, merged.coverage]);
    return { openSourceImpact: makeMetric<OpenSourceImpactValue>(null, unavailableCoverage, "Counts come from GitHub Search API author/date queries. Metrics are unavailable if those queries cannot be collected.") };
  }
  const values: OpenSourceImpactValue = {
    externalRepositories: externalRepos.size,
    organizations: [],
    repositories: externalRepositories,
    pullRequestsOpened: pr.total ?? (pr.coverage.state === "unavailable" && !pr.items.length ? null : pr.items.length),
    mergedPullRequests: merged.total ?? (merged.coverage.state === "unavailable" && !merged.items.length ? null : merged.items.length),
    issuesOpened: issues.total ?? (issues.coverage.state === "unavailable" && !issues.items.length ? null : issues.items.length),
  };
  const coverage = mergeCoverage([pr.coverage, issues.coverage, merged.coverage]);
  return { openSourceImpact: makeMetric(values, coverage, "Counts come from GitHub Search API author/date queries. External repository count is deduplicated from returned public PR/issue result records; private scope and pagination/search limits can make that distinct-repository count partial.") };
}

export function collaborationMetrics(collection: GitHubCollection) {
  const pr = collection.activity.pullRequests;
  const issues = collection.activity.issues;
  const reviews = collection.activity.reviews;
  const merged = collection.activity.mergedPullRequests;
  if (pr.total === null && issues.total === null && reviews.total === null && merged.total === null) {
    const unavailableCoverage = mergeCoverage([pr.coverage, issues.coverage, reviews.coverage, merged.coverage]);
    return { collaboration: makeMetric<CollaborationValue>(null, unavailableCoverage, "PR, issue, and review activity totals from GitHub Search and contribution collection sources.") };
  }
  const value: CollaborationValue = {
    pullRequestsOpened: pr.total ?? (pr.coverage.state === "unavailable" && !pr.items.length ? null : pr.items.length),
    pullRequestsMerged: merged.total,
    issuesOpened: issues.total ?? (issues.coverage.state === "unavailable" && !issues.items.length ? null : issues.items.length),
    pullRequestReviews: reviews.total,
    distinctExternalRepositoriesObserved: new Set([...pr.items, ...issues.items].filter((item) => item.repositoryFullName.split("/")[0]?.toLowerCase() !== collection.profile.login.toLowerCase()).map((item) => item.repositoryFullName.toLowerCase())).size,
  };
  const coverage = mergeCoverage([pr.coverage, issues.coverage, reviews.coverage, merged.coverage]);
  return { collaboration: makeMetric(value, coverage, "PRs/issues/merged PRs from GitHub Search by author and creation year; reviews from GraphQL contribution category total; distinct external repos from returned PR/issue result records.") };
}

function mergeCoverage(items: CoverageItem[]): CoverageItem {
  const states = items.map((item) => item.state);
  const state = states.includes("unavailable") ? (states.some((entry) => entry !== "unavailable") ? "partial" : "unavailable") : states.includes("partial") ? "partial" : "complete";
  return { state, source: items.some((item) => item.source === "github_graphql") ? "github_graphql" : "github_rest", note: items.map((item) => item.note).filter(Boolean).join(" "), truncated: items.some((item) => item.truncated) };
}

