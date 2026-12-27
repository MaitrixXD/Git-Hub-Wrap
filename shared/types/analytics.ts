import type { CoverageItem, NormalizedActivityItem, NormalizedCommit, NormalizedContributionDay } from "@/shared/types/github";

export type MetricAvailability<T> = {
  status: "available" | "unavailable";
  value: T | null;
  source: CoverageItem["source"] | null;
  coverage: CoverageItem["state"];
  definition: string;
  calculationVersion: "1.0.0";
  note?: string;
};

export type StreakValue = { days: number; startDate: string | null; endDate: string | null };
export type MonthValue = { month: number; label: string; contributions: number; averageMonthlyContributions: number | null; ratioToAverage: number | null };
export type MonthlyActivityValue = { month: number; label: string; contributions: number };
export type PeakDayValue = { date: string; weekday: string; contributions: number };
export type PersonalityValue = { id: string; title: string; description: string; evidence: string[]; ruleId: string };
export type AwardValue = { id: string; title: string; description: string; evidence: string[]; ruleId: string };
export type CommitTimeDistribution = { timezone: string; totalCommits: number; buckets: Array<{ id: "early_bird" | "daytime" | "evening" | "night_owl"; label: string; count: number; share: number }>; dominantWindow: string | null };
export type RepositoryActivityValue = { repositoryFullName: string; repositoryUrl: string; authoredCommitsObserved: number; description?: string | null; primaryLanguage?: string | null; stars?: number; forks?: number };
export type NewRepositoryValue = { name: string; url: string; description: string | null; createdAt: string };
export type FirstLastCommitValue = { first: Pick<NormalizedCommit, "sha" | "repositoryFullName" | "repositoryUrl" | "url" | "authoredAt" | "message">; last: Pick<NormalizedCommit, "sha" | "repositoryFullName" | "repositoryUrl" | "url" | "authoredAt" | "message"> };
export type OpenSourceImpactValue = {
  externalRepositories: number;
  organizations: string[];
  repositories: Array<{ fullName: string; url: string; notableItems: Array<{ title: string; url: string; kind: "pull_request" | "issue"; merged: boolean; number?: number; status?: "open" | "merged" | "closed" }> }>;
  pullRequestsOpened: number | null;
  mergedPullRequests: number | null;
  issuesOpened: number | null;
};
export type CollaborationValue = { pullRequestsOpened: number | null; pullRequestsMerged: number | null; issuesOpened: number | null; pullRequestReviews: number | null; distinctExternalRepositoriesObserved: number };
export type CodingDnaValue = { dimensions: Array<{ id: string; label: string; value: number | null; sourceMetric: string; interpretation: string }> };

export type AnalyticsReport = {
  calculationVersion: "1.0.0";
  year: number;
  generatedAt: string;
  metrics: {
    totalContributions: MetricAvailability<number>;
    dailyContributions: MetricAvailability<NormalizedContributionDay[]>;
    contributionDays: MetricAvailability<number>;
    monthlyContributionDistribution: MetricAvailability<MonthlyActivityValue[]>;
    longestStreak: MetricAvailability<StreakValue>;
    mostActiveMonth: MetricAvailability<MonthValue>;
    peakDay: MetricAvailability<PeakDayValue>;
    topLanguages: MetricAvailability<Array<{ name: string; bytes: number; share: number }>>;
    publicOwnedRepositoryCount: MetricAvailability<number>;
    repositoriesContributedTo: MetricAvailability<number>;
    authoredCommitCount: MetricAvailability<number>;
    newRepositoryCount: MetricAvailability<number>;
    firstNewRepository: MetricAvailability<NewRepositoryValue>;
    mostStarredPublicOwnedRepository: MetricAvailability<{ name: string; url: string; description: string | null; primaryLanguage: string | null; stars: number; forks: number }>;
    mostForkedPublicOwnedRepository: MetricAvailability<{ name: string; url: string; description: string | null; forks: number; stars: number }>;
    repositoryActivityRankedByYear: MetricAvailability<RepositoryActivityValue[]>;
    biggestRepository: MetricAvailability<RepositoryActivityValue>;
    activeTimeWindow: MetricAvailability<CommitTimeDistribution>;
    openSourceImpact: MetricAvailability<OpenSourceImpactValue>;
    collaboration: MetricAvailability<CollaborationValue>;
    firstLastContributionDates: MetricAvailability<{ first: string; last: string }>;
    firstLastCommit: MetricAvailability<FirstLastCommitValue>;
    codingDna: MetricAvailability<CodingDnaValue>;
  };
  identity: {
    languagePersonality: MetricAvailability<PersonalityValue>;
    developerPersonality: MetricAvailability<PersonalityValue>;
    developerAward: MetricAvailability<AwardValue>;
  };
  coverage: AnalyticsReportCoverage;
};

export type AnalyticsReportCoverage = {
  contributions: CoverageItem;
  repositories: CoverageItem;
  languages: CoverageItem;
  excludedOrUnavailable: string[];
};
