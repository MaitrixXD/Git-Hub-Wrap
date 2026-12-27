import type { AnalyticsReport } from "./analytics";

export type IdentityCategory = "developer" | "timing" | "language";
export type IdentityFeature = {
  category: IdentityCategory;
  title: string;
  description: string;
  stats: Array<{ label: string; value: string }>;
};
export type IdentityReveal = {
  features: IdentityFeature[];
  days: Array<{ date: string; count: number; weekday: number }>;
  year: number;
  throughDate?: string;
  login?: string;
  publicRepositories?: number;
  contributions?: number;
  streakRange?: { startDate: string; endDate: string };
  buckets: NonNullable<AnalyticsReport["metrics"]["activeTimeWindow"]["value"]>["buckets"];
  languages: NonNullable<AnalyticsReport["metrics"]["topLanguages"]["value"]>;
};

export function buildIdentityReveal(analytics: AnalyticsReport, login?: string): IdentityReveal {
  const features: IdentityFeature[] = [];
  const { developerPersonality: developer, languagePersonality: language } = analytics.identity;
  const { activeTimeWindow: timing, topLanguages, dailyContributions, contributionDays, longestStreak, publicOwnedRepositoryCount, totalContributions } = analytics.metrics;
  if (developer.status === "available" && developer.value) {
    const stats: IdentityFeature["stats"] = [];
    if (contributionDays.status === "available" && contributionDays.value !== null) stats.push({ label: "Active days", value: contributionDays.value.toLocaleString() });
    if (longestStreak.status === "available" && longestStreak.value) stats.push({ label: "Longest streak", value: longestStreak.value.days + " days" });
    features.push({ category: "developer", title: developer.value.title, description: developer.value.description, stats });
  }
  const window = timing.status === "available" && timing.value && timing.value.totalCommits > 0
    ? timing.value.buckets.find(b => b.id === timing.value?.dominantWindow) : undefined;
  if (window && timing.value) {
    features.push({ category: "timing", title: window.label.split(" (")[0], description: "Your most frequent observed commit window in " + timing.value.timezone + ".", stats: [
      { label: "Dominant window", value: window.label.match(/\((.*)\)/)?.[1] ?? window.label },
      { label: "Commit share", value: (window.share * 100).toFixed(1) + "%" },
      { label: "Observed commits", value: window.count.toLocaleString() },
    ] });
  }
  if (language.status === "available" && language.value && topLanguages.status === "available" && topLanguages.value?.some(l => l.bytes > 0)) {
    const top = topLanguages.value[0];
    features.push({ category: "language", title: language.value.title, description: language.value.description, stats: [
      { label: "Leading language", value: top.name },
      { label: "Byte share", value: (top.share * 100).toFixed(1) + "%" },
      { label: "Language bytes", value: top.bytes.toLocaleString() },
    ] });
  }
  return { features, year: analytics.year, login,
    publicRepositories: publicOwnedRepositoryCount?.status === "available" ? publicOwnedRepositoryCount.value ?? undefined : undefined,
    contributions: totalContributions?.status === "available" ? totalContributions.value ?? undefined : undefined,
    streakRange: longestStreak.value?.startDate && longestStreak.value.endDate ? { startDate: longestStreak.value.startDate, endDate: longestStreak.value.endDate } : undefined,
    days: dailyContributions.status === "available" ? dailyContributions.value ?? [] : [],
    throughDate: analytics.year === new Date().getUTCFullYear() ? new Date().toISOString().slice(0,10) : undefined,
    buckets: timing.status === "available" ? timing.value?.buckets ?? [] : [],
    languages: topLanguages.status === "available" ? topLanguages.value ?? [] : [],
  };
}

export function identityLayout(count: number): "empty" | "single" | "two" | "three" {
  if (count === 0) return "empty";
  if (count === 1) return "single";
  if (count === 2) return "two";
  if (count === 3) return "three";
  throw new RangeError("Expected zero to three identities");
}
