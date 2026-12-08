import "server-only";
import type { GitHubCollection } from "@/shared/types/github";
import type { MetricAvailability, PersonalityValue, AwardValue } from "@/shared/types/analytics";
import { calculateLongestStreak } from "@/server/analytics/contributions";

const VERSION = "1.0.0" as const;

function available<T>(value: T | null, source: MetricAvailability<unknown>["source"], coverage: MetricAvailability<unknown>["coverage"], definition: string, note?: string): MetricAvailability<T> {
  return { status: value === null ? "unavailable" : "available", value, source, coverage, definition, calculationVersion: VERSION, note };
}

function unavailable<T>(definition: string, note: string): MetricAvailability<T> {
  return { status: "unavailable", value: null, source: null, coverage: "unavailable", definition, calculationVersion: VERSION, note };
}

export function classifyLanguagePersonality(collection: GitHubCollection): MetricAvailability<PersonalityValue> {
  const coverage = collection.coverage.languages;
  const languages = collection.languageTotals.filter((entry) => entry.bytes > 0);
  if (coverage.state === "unavailable" || !languages.length) return unavailable("Rule-based label from current GitHub repository language byte distribution.", "Language byte data is unavailable or empty.");
  const top = languages[0];
  const share = top.share;
  let value: PersonalityValue;
  if (languages.length >= 5 && share < 0.45) {
    value = { id: "polyglot-developer", title: "The Polyglot Developer", description: "Your included repositories span several languages without one dominating the mix.", evidence: [`${languages.length} languages appear in the included byte distribution.`, `Top language share: ${(share * 100).toFixed(1)}%.`], ruleId: "language.polyglot.v1" };
  } else {
    value = { id: `language-${slug(top.name)}`, title: `The ${top.name} Enthusiast`, description: `${top.name} has the largest byte count in the included repository language data.`, evidence: [`${top.name}: ${top.bytes} bytes (${(share * 100).toFixed(1)}% of included language bytes).`], ruleId: "language.dominant.v1" };
  }
  return available(value, coverage.source, coverage.state, "If at least five languages are present and the top language share is below 45%, assign Polyglot Developer; otherwise name the highest-byte language. Ties follow the input distribution order.", coverage.note);
}

export function classifyDeveloperPersonality(collection: GitHubCollection): MetricAvailability<PersonalityValue> {
  const contributionCoverage = collection.coverage.contributions;
  if (contributionCoverage.state === "unavailable" || !collection.contributions.days.length) return unavailable("Rule-based activity identity using the selected-year contribution calendar.", "Contribution calendar is unavailable.");
  const days = collection.contributions.days;
  const positiveDays = days.filter((day) => day.count > 0);
  if (!positiveDays.length) {
    const noActivity: PersonalityValue = { id: "quiet-year", title: "The Fresh Start", description: "A year with no contribution days in the available GitHub calendar.", evidence: ["0 active dates in the available calendar."], ruleId: "activity.empty.v1" };
    return available(noActivity, contributionCoverage.source, contributionCoverage.state, "If no returned day has a positive contribution count, assign Fresh Start.", contributionCoverage.note);
  }
  const streak = calculateLongestStreak(days)?.days ?? 0;
  const activeShare = positiveDays.length / days.length;
  let value: PersonalityValue;
  if (streak >= 14) {
    value = { id: "consistent-coder", title: "The Consistent Coder", description: "Your available contribution calendar includes a two-week or longer run of activity.", evidence: [`Longest available streak: ${streak} days.`], ruleId: "activity.consistency.v1" };
  } else if (activeShare >= 0.5) {
    value = { id: "steady-builder", title: "The Steady Builder", description: "You had contributions on at least half of the returned calendar dates.", evidence: [`Active dates: ${(activeShare * 100).toFixed(1)}% of returned days.`], ruleId: "activity.frequency.v1" };
  } else if (collection.coverage.repositories.state !== "unavailable" && collection.repositories.length > 0) {
    value = { id: "builder", title: "The Builder", description: "You have public repositories in the current data, alongside your contribution activity.", evidence: [`${collection.repositories.length} public repositories were returned.`], ruleId: "activity.builder.v1" };
  } else {
    value = { id: "sprint-developer", title: "The Sprint Developer", description: "Your available activity appears in shorter bursts rather than a long steady streak.", evidence: [`Longest available streak: ${streak} days.`, `Active dates: ${(activeShare * 100).toFixed(1)}%.`], ruleId: "activity.bursts.v1" };
  }
  const note = contributionCoverage.state === "partial" ? "Classification uses only the partial returned calendar and may change with fuller coverage." : contributionCoverage.note;
  return available(value, contributionCoverage.source, contributionCoverage.state, "Priority rules: zero activity → Fresh Start; longest streak ≥14 days → Consistent Coder; otherwise active-day share ≥50% → Steady Builder; otherwise public repository present → Builder; else Sprint Developer.", note);
}

export function assignDeveloperAward(collection: GitHubCollection): MetricAvailability<AwardValue> {
  const coverage = collection.coverage.contributions;
  if (coverage.state === "unavailable" || !collection.contributions.days.length) return unavailable("Deterministic award rule based on contribution calendar and available repository/language data.", "Contribution calendar is unavailable.");
  const streak = calculateLongestStreak(collection.contributions.days)?.days ?? 0;
  const repositoryCount = collection.repositories.length;
  const languages = collection.languageTotals.length;
  let award: AwardValue;
  if (streak >= 14) {
    award = { id: "consistency-champion", title: "The Consistency Champion", description: "A 14-day contribution streak earned this sample award.", evidence: [`Longest available streak: ${streak} days.`], ruleId: "award.consistency.v1" };
  } else if (languages >= 5) {
    award = { id: "language-collector", title: "The Language Collector", description: "Your included repository language data spans at least five languages.", evidence: [`${languages} languages in included repository byte totals.`], ruleId: "award.language-collector.v1" };
  } else if (repositoryCount >= 10) {
    award = { id: "repository-architect", title: "The Repository Architect", description: "At least ten public repositories appear in the collected scope.", evidence: [`${repositoryCount} public repositories returned.`], ruleId: "award.repository-architect.v1" };
  } else if (collection.contributions.total && collection.contributions.total >= 1000) {
    award = { id: "contribution-milestone", title: "The Shipping Streak", description: "You crossed 1,000 GitHub-defined contributions in the available year calendar.", evidence: [`${collection.contributions.total} contributions in the available calendar.`], ruleId: "award.contribution-milestone.v1" };
  } else {
    award = { id: "year-in-code", title: "The Year in Code", description: "Your available activity earned a place in this year’s recap.", evidence: [`${collection.contributions.days.filter((day) => day.count > 0).length} active calendar dates in the returned data.`], ruleId: "award.participation.v1" };
  }
  const note = coverage.state === "partial" ? "Award chosen from partial contribution and repository data; evidence is shown so users can assess the scope." : coverage.note;
  return available(award, coverage.source, coverage.state, "Priority: streak ≥14 → Consistency Champion; else ≥5 languages → Language Collector; else ≥10 public repositories → Repository Architect; else ≥1,000 contributions → Shipping Streak; else Year in Code.", note);
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "language";
}

