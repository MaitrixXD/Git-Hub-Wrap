import "server-only";
import { githubGraphQL } from "@/server/github/client";
import type { NormalizedContributionDay } from "@/shared/types/github";
import { contributionLevel } from "@/server/github/normalize";

const CONTRIBUTIONS_QUERY = `
query CodeWrappedContributions($from: DateTime!, $to: DateTime!) {
  viewer {
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalRepositoryContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount weekday contributionLevel }
        }
      }
    }
  }
  rateLimit { remaining resetAt }
}`;

type ResponseData = {
  viewer: { contributionsCollection: {
    totalCommitContributions: number;
    totalIssueContributions: number;
    totalPullRequestContributions: number;
    totalPullRequestReviewContributions: number;
    totalRepositoryContributions: number;
    contributionCalendar: { totalContributions: number; weeks: Array<{ contributionDays: Array<{ date: string; contributionCount: number; weekday: number; contributionLevel: string }> }> };
  } };
  rateLimit: { remaining: number; resetAt: string };
};

export async function getContributionCalendar(year: number, token: string) {
  const from = `${year}-01-01T00:00:00Z`;
  const to = `${year}-12-31T23:59:59Z`;
  const result = await githubGraphQL<ResponseData>(CONTRIBUTIONS_QUERY, { from, to }, token);
  const collection = result.data.viewer.contributionsCollection;
  const days: NormalizedContributionDay[] = collection.contributionCalendar.weeks.flatMap((week) => week.contributionDays.map((day) => ({
    date: day.date,
    weekday: day.weekday,
    count: day.contributionCount,
    level: contributionLevel(day.contributionCount, day.contributionLevel),
  }))).filter((day) => day.date.startsWith(`${year}-`));
  const expectedDays = new Date(Date.UTC(year + 1, 0, 1)).getTime() - new Date(Date.UTC(year, 0, 1)).getTime();
  const dayCountComplete = days.length === expectedDays / 86_400_000;
  return {
    total: collection.contributionCalendar.totalContributions,
    days,
    totalCommitContributions: collection.totalCommitContributions,
    totalIssueContributions: collection.totalIssueContributions,
    totalPullRequestContributions: collection.totalPullRequestContributions,
    totalPullRequestReviewContributions: collection.totalPullRequestReviewContributions,
    totalRepositoryContributions: collection.totalRepositoryContributions,
    complete: dayCountComplete,
    rateLimit: result.data.rateLimit,
  };
}

