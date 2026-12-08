import "server-only";
import type { AnalyticsReport } from "@/shared/types/analytics";
import type { GitHubCollection } from "@/shared/types/github";
import { contributionMetrics } from "@/server/analytics/contributions";
import { codingDnaMetrics, commitMetrics, contributionDateBounds, collaborationMetrics, openSourceMetrics, repositoryActivityMetrics } from "@/server/analytics/activity";
import { repositoryMetrics } from "@/server/analytics/repositories";
import { assignDeveloperAward, classifyDeveloperPersonality, classifyLanguagePersonality } from "@/server/analytics/rules";

export const ANALYTICS_VERSION = "1.0.0" as const;

export function calculateAnalytics(collection: GitHubCollection): AnalyticsReport {
  const contributions = contributionMetrics(collection);
  const repositories = repositoryMetrics(collection);
  const languagePersonality = classifyLanguagePersonality(collection);
  const developerPersonality = classifyDeveloperPersonality(collection);
  const developerAward = assignDeveloperAward(collection);
  const activity = commitMetrics(collection);
  const openSourceImpact = openSourceMetrics(collection);
  const collaboration = collaborationMetrics(collection);
  const dates = contributionDateBounds(collection);
  const extraRepositories = repositoryActivityMetrics(collection);
  const codingDna = codingDnaMetrics(collection);
  const excludedOrUnavailable = [
    collection.activity.commits.coverage.state !== "complete" ? "Annual authored commits are a bounded scan; repository ranking, first/last observed commit, and time-of-day results describe fetched records only." : "",
    collection.activity.pullRequests.coverage.state !== "complete" || collection.activity.issues.coverage.state !== "complete" ? "Search-based PR and issue results may be capped or partial; individual review records are not collected." : "",
    collection.coverage.languages.state !== "complete" ? "Language distribution is a current snapshot over a partial public-owned repository scope, not selected-year authored code." : "",
    "Private and collaborator repositories: excluded by the current repository data scope.",
  ].filter(Boolean);

  return {
    calculationVersion: ANALYTICS_VERSION,
    year: collection.year,
    generatedAt: new Date().toISOString(),
    metrics: {
      ...contributions,
      ...repositories,
      ...activity,
      ...openSourceImpact,
      ...collaboration,
      ...dates,
      ...extraRepositories,
      ...codingDna,
    },
    identity: { languagePersonality, developerPersonality, developerAward },
    coverage: {
      contributions: collection.coverage.contributions,
      repositories: collection.coverage.repositories,
      languages: collection.coverage.languages,
      excludedOrUnavailable,
    },
  };
}

