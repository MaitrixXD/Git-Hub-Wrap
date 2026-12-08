import "server-only";
import { createHash } from "node:crypto";
import { clearCache, getCached, hasCached, setCached } from "@/server/github/cache";
import { GitHubApiError } from "@/server/github/errors";
import { getContributionCalendar } from "@/server/github/graphql/contributions";
import { languageDistribution } from "@/server/github/normalize";
import { getRepositoryLanguages, listPublicRepositoryPage } from "@/server/github/rest/repositories";
import { collectAuthoredCommits, searchAuthoredItems } from "@/server/github/rest/activity";
import type { GitHubCollection, NormalizedRepository } from "@/shared/types/github";

const CACHE_TTL_SECONDS = 300;
const MAX_REPOSITORY_PAGES = 5;
const MAX_LANGUAGE_REPOSITORIES = 30;

function collectionCacheKey(token: string, year: number) { return `github-collection:${createHash("sha256").update(token).digest("hex")}:${year}`; }

export function hasCollectionCache(token: string, year: number) { return hasCached<GitHubCollection>(collectionCacheKey(token, year)); }

export function clearCollectionCache(token: string) {
  const currentYear = new Date().getUTCFullYear();
  for (let year = 2008; year <= currentYear; year += 1) clearCache(collectionCacheKey(token, year));
}

export async function collectGitHubData(input: { userId: number; login: string; displayName: string | null; avatarUrl: string; profileUrl: string; token: string; year: number }): Promise<GitHubCollection> {
  const cacheKey = collectionCacheKey(input.token, input.year);
  const cached = getCached<GitHubCollection>(cacheKey);
  if (cached) return cached;

  const generatedAt = new Date().toISOString();
  const base: GitHubCollection = {
    schemaVersion: 1,
    generatedAt,
    year: input.year,
    profile: { id: input.userId, login: input.login, displayName: input.displayName, avatarUrl: input.avatarUrl, profileUrl: input.profileUrl },
    contributions: { total: null, days: [], totalCommitContributions: null, totalIssueContributions: null, totalPullRequestContributions: null, totalPullRequestReviewContributions: null, totalRepositoryContributions: null },
    repositories: [], languageTotals: [], rateLimit: { remaining: null, resetAt: null },
    activity: {
      commits: { total: null, items: [], coverage: { state: "unavailable", source: "github_rest", note: "Authored commit history was not collected." } },
      pullRequests: { total: null, items: [], coverage: { state: "unavailable", source: "github_rest", note: "Authored pull requests were not collected." } },
      issues: { total: null, items: [], coverage: { state: "unavailable", source: "github_rest", note: "Authored issues were not collected." } },
      reviews: { total: null, items: [], coverage: { state: "unavailable", source: "github_graphql", note: "Review count is available from the contribution collection when returned; individual review records are not collected." } },
      mergedPullRequests: { total: null, items: [], coverage: { state: "unavailable", source: "github_rest", note: "Merged pull requests were not collected." } },
      newRepositories: { total: null, repositories: [], coverage: { state: "unavailable", source: "github_rest", note: "Repository creation dates were not collected." } },
    },
    coverage: {
      profile: { state: "complete", source: "github_rest" },
      contributions: { state: "unavailable", source: "github_graphql", note: "Contribution collection was not returned." },
      repositories: { state: "unavailable", source: "github_rest", note: "Repository collection was not returned." },
      languages: { state: "unavailable", source: "github_rest", note: "No repository language data was returned." },
      perRepositoryYearlyCommits: { state: "unavailable", source: "github_rest", note: "The bounded collection does not enumerate annual per-repository commit totals." },
      privateRepositoryMetadata: { state: "unavailable", source: "github_rest", note: "Private repository metadata is excluded in this release." },
      activityTimestamps: { state: "unavailable", source: "github_rest", note: "Complete authored commit timestamps are not enumerated in this bounded request." },
      repositoryScope: "public_owned_only",
    },
  };
  const failures: string[] = [];

  try {
    const contributions = await getContributionCalendar(input.year, input.token);
    if (contributions) {
      base.contributions = {
        total: contributions.total,
        days: contributions.days,
        totalCommitContributions: contributions.totalCommitContributions,
        totalIssueContributions: contributions.totalIssueContributions,
        totalPullRequestContributions: contributions.totalPullRequestContributions,
        totalPullRequestReviewContributions: contributions.totalPullRequestReviewContributions,
        totalRepositoryContributions: contributions.totalRepositoryContributions,
      };
      base.activity.reviews = {
        total: contributions.totalPullRequestReviewContributions,
        items: [],
        coverage: { state: contributions.complete ? "complete" : "partial", source: "github_graphql", note: "GitHub's contribution category total for pull request reviews; individual review events and repository names are not included." },
      };
      base.coverage.contributions = { state: contributions.complete ? "complete" : "partial", source: "github_graphql", note: "GitHub viewer contribution calendar and category totals; the current flow requests read:user only, so private contribution inclusion is not guaranteed.", truncated: !contributions.complete };
      base.rateLimit.remaining = contributions.rateLimit.remaining;
      base.rateLimit.resetAt = contributions.rateLimit.resetAt;
    }
  } catch (error) {
    if (error instanceof GitHubApiError && error.code === "rate_limited") throw error;
    failures.push("contributions");
    if (error instanceof GitHubApiError && error.code === "graphql_error") base.coverage.contributions.note = "GitHub did not provide one or more contribution fields for the granted access.";
    else base.coverage.contributions.note = "GitHub contribution data could not be fetched.";
  }

  let next: string | null = null;
  let pageCount = 0;
  let repositoryPaginationComplete = true;
  const repositories: NormalizedRepository[] = [];
  try {
    while (pageCount < MAX_REPOSITORY_PAGES) {
      const page = await listPublicRepositoryPage(input.login, input.token, next ?? undefined);
      pageCount += 1;
      repositories.push(...page.repositories);
      base.rateLimit.remaining = page.remaining;
      base.rateLimit.resetAt = page.resetAt;
      next = page.next;
      if (!next) break;
    }
    if (next) repositoryPaginationComplete = false;
    base.repositories = repositories;
    base.coverage.repositories = {
      state: "partial",
      source: "github_rest",
      note: `Public repository listing only. read:user does not grant access to the authenticated-user repository endpoint, so private and collaborator repositories are excluded. ${repositoryPaginationComplete ? "All public owned repository pages were read." : `Stopped after ${MAX_REPOSITORY_PAGES} pages to stay within the request budget.`}`,
      observedPages: pageCount,
      truncated: !repositoryPaginationComplete || !repositories.length,
    };
  } catch (error) {
    if (error instanceof GitHubApiError && error.code === "rate_limited") throw error;
    failures.push("repositories");
    base.repositories = repositories;
    base.coverage.repositories = { state: repositories.length ? "partial" : "unavailable", source: "github_rest", note: "The repository listing failed; any returned repositories are partial.", observedPages: pageCount, truncated: true };
  }

  const languageTargets = repositories.filter((repo) => !repo.fork && !repo.archived).slice(0, MAX_LANGUAGE_REPOSITORIES);
  let languageFailures = 0;
  for (const repository of languageTargets) {
    const [owner, repo] = repository.fullName.split("/");
    try {
      repository.languages = await getRepositoryLanguages(owner, repo, input.token);
    } catch (error) {
      if (error instanceof GitHubApiError && error.code === "rate_limited") throw error;
      languageFailures += 1;
    }
  }
  base.languageTotals = languageDistribution(repositories);
  const languageScopeLimited = languageTargets.length < repositories.filter((repo) => !repo.fork && !repo.archived).length;
  const languagesPartial = languageFailures > 0 || languageScopeLimited || !repositoryPaginationComplete || base.coverage.repositories.state !== "complete";
  if (base.languageTotals.length) {
    base.coverage.languages = {
      state: languagesPartial ? "partial" : "complete",
      source: "github_rest",
      note: `${base.languageTotals.length} current repository language totals from public owned repositories only; private and collaborator repositories are excluded under the granted scope. This is not language usage during the selected year.${languageFailures ? ` ${languageFailures} repository language requests failed.` : ""}`,
      observedPages: languageTargets.length,
      truncated: languagesPartial,
    };
  } else if (repositories.length && !failures.includes("repositories")) {
    base.coverage.languages = { state: "unavailable", source: "github_rest", note: "GitHub returned no language byte counts for the included repositories." };
  }
  if (languageTargets.length === 0 && repositories.length === 0 && base.coverage.repositories.state !== "unavailable") {
    base.coverage.languages = { state: base.coverage.repositories.state, source: "github_rest", note: "No public owned non-fork repositories were returned in the available repository scope; language distribution is empty for that scope." };
  }
  const newRepositoryRows = repositories.filter((repository) => repository.createdAt >= `${input.year}-01-01T00:00:00Z` && repository.createdAt < `${input.year + 1}-01-01T00:00:00Z`);
  base.activity.newRepositories = { total: newRepositoryRows.length, repositories: newRepositoryRows, coverage: { state: base.coverage.repositories.state, source: "github_rest", note: `Count of visible public owned repositories with created_at in ${input.year}; private and collaborator-owned repository creations are not included.` } };

  const commitResult = await collectAuthoredCommits({ login: input.login, year: input.year, repositories, token: input.token });
  base.activity.commits = { total: commitResult.total, items: commitResult.items, coverage: commitResult.coverage };
  const activityQueries = await Promise.allSettled([
    searchAuthoredItems({ login: input.login, year: input.year, kind: "pull_request", token: input.token }),
    searchAuthoredItems({ login: input.login, year: input.year, kind: "issue", token: input.token }),
    searchAuthoredItems({ login: input.login, year: input.year, kind: "pull_request", merged: true, token: input.token }),
  ]);
  const [pullRequests, issues, mergedPullRequests] = activityQueries;
  if (pullRequests.status === "fulfilled") {
    const mergedIds = new Set(mergedPullRequests.status === "fulfilled" ? mergedPullRequests.value.items.map((item) => item.id) : []);
    base.activity.pullRequests = { ...pullRequests.value, items: pullRequests.value.items.map((item) => ({ ...item, merged: mergedIds.has(item.id) })), coverage: { ...pullRequests.value.coverage, note: `${pullRequests.value.coverage.note} Merged item flags are cross-referenced with the separately paginated merged search result.` } };
  } else {
    base.activity.pullRequests.coverage = { state: "unavailable", source: "github_rest", note: "Authored pull request search failed." };
  }
  if (issues.status === "fulfilled") base.activity.issues = issues.value;
  else base.activity.issues.coverage = { state: "unavailable", source: "github_rest", note: "Authored issue search failed." };
  if (mergedPullRequests.status === "fulfilled") base.activity.mergedPullRequests = mergedPullRequests.value;
  else base.activity.mergedPullRequests.coverage = { state: "unavailable", source: "github_rest", note: "Merged pull request search failed." };
  if (commitResult.rateLimited || activityQueries.some((result) => result.status === "rejected" && result.reason instanceof GitHubApiError && result.reason.code === "rate_limited")) {
    base.rateLimit.remaining = 0;
  }
  if (failures.length) base.coverage.profile = { state: "complete", source: "github_rest", note: `Partial collection. Failed categories: ${failures.join(", ")}.` };

  setCached(cacheKey, base, CACHE_TTL_SECONDS);
  return base;
}
