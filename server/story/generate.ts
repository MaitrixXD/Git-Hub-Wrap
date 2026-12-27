import { getDeveloperArchetype } from "@/shared/types/developer-archetype";
import { buildIdentityReveal } from "@/shared/types/identity-reveal";
import "server-only";
import type { AnalyticsReport, MetricAvailability } from "@/shared/types/analytics";
import type { GeneratedStory, StoryMetric, StorySlide, StorySlideType } from "@/shared/types/story";

function metric<T>(analytics: AnalyticsReport, key: keyof AnalyticsReport["metrics"]): MetricAvailability<T> {
  return analytics.metrics[key] as MetricAvailability<T>;
}

function metricRef<T>(id: string, label: string, value: T, source: MetricAvailability<T>): StoryMetric {
  return { id, label, value, metric: source as MetricAvailability<unknown> };
}

function derivedMetricRef<T>(id: string, label: string, value: T, source: MetricAvailability<unknown>): StoryMetric {
  return { id, label, value, metric: { ...source, status: "available", value } };
}

function slide(id: string, type: StorySlideType, headline: string, narrative: string, metrics: StoryMetric[], visualizationData: Record<string, unknown> | null, eligible: boolean, reason?: string): StorySlide {
  return { id, type, headline, narrative, metrics, visualizationData, displayEligibility: { eligible, ...(eligible ? {} : { reason }) } };
}

export function generateStory(analytics: AnalyticsReport, login: string, profile?: { displayName: string | null; avatarUrl: string; profileUrl: string }): GeneratedStory {
  const slides: StorySlide[] = [];
  const get = <T,>(key: keyof AnalyticsReport["metrics"]) => metric<T>(analytics, key);
  const total = get<number>("totalContributions");
  const contributionDays = get<number>("contributionDays");
  const daily = get<NonNullable<AnalyticsReport["metrics"]["dailyContributions"]["value"]>>("dailyContributions");
  const monthly = get<NonNullable<AnalyticsReport["metrics"]["monthlyContributionDistribution"]["value"]>>("monthlyContributionDistribution");
  const authoredCommits = get<number>("authoredCommitCount");
  const contributedRepositories = get<number>("repositoriesContributedTo");
  const month = get<NonNullable<AnalyticsReport["metrics"]["mostActiveMonth"]["value"]>>("mostActiveMonth");
  const peak = get<NonNullable<AnalyticsReport["metrics"]["peakDay"]["value"]>>("peakDay");
  const languages = get<NonNullable<AnalyticsReport["metrics"]["topLanguages"]["value"]>>("topLanguages");
  const dna = get<NonNullable<AnalyticsReport["metrics"]["codingDna"]["value"]>>("codingDna");
  const openSource = get<NonNullable<AnalyticsReport["metrics"]["openSourceImpact"]["value"]>>("openSourceImpact");
  const collaboration = get<NonNullable<AnalyticsReport["metrics"]["collaboration"]["value"]>>("collaboration");
  const biggest = get<NonNullable<AnalyticsReport["metrics"]["biggestRepository"]["value"]>>("biggestRepository");
  const languagePersonality = analytics.identity.languagePersonality;
  const today = new Date();
  const yearToDate = analytics.year === today.getUTCFullYear();
  const endDate = yearToDate ? today.toISOString().slice(0, 10) : `${analytics.year}-12-31`;
  const yearName = `${analytics.year}${yearToDate ? " so far" : ""}`;

  slides.push(slide("opening", "opening", `Hey ${profile?.displayName || login}, this was YOUR year.`, `Your ${yearName} in code, built from the GitHub activity available for this account.`, [], {
    layout: "opening", label: login, displayName: profile?.displayName ?? login, avatarUrl: profile?.avatarUrl ?? null,
    profileUrl: profile?.profileUrl ?? `https://github.com/${encodeURIComponent(login)}`, year: analytics.year, yearToDate,
    dateRange: `JAN 01 — ${endDate.slice(5).replace("-", "/")}, ${analytics.year}`,
  }, true));

  if (total.value !== null && contributionDays.value !== null) {
    const activityMetrics: Array<{ label: string; value: string | number }> = [];
    const slideMetrics: StoryMetric[] = [metricRef("totalContributions", "Contributions", total.value, total), metricRef("contributionDays", "Active dates", contributionDays.value, contributionDays)];
    if (authoredCommits.value !== null) { activityMetrics.push({ label: "Commits", value: authoredCommits.value }); slideMetrics.push(metricRef("authoredCommitCount", "Authored commits", authoredCommits.value, authoredCommits)); }
    const pr = collaboration.value?.pullRequestsOpened;
    const issues = collaboration.value?.issuesOpened;
    const reviews = collaboration.value?.pullRequestReviews;
    if (pr != null) activityMetrics.push({ label: "Pull requests", value: pr });
    if (issues != null) activityMetrics.push({ label: "Issues", value: issues });
    if (reviews != null) activityMetrics.push({ label: "Reviews", value: reviews });
    if (contributedRepositories.value !== null) activityMetrics.push({ label: "Repositories", value: contributedRepositories.value });
    slides.push(slide("year-summary", "year_summary", `${total.value.toLocaleString()} contributions in ${yearName}`, `GitHub recorded ${total.value.toLocaleString()} contributions across ${contributionDays.value.toLocaleString()} active dates in the returned calendar. Category totals are shown separately because they can overlap.`, slideMetrics, {
    layout: "year-summary", year: analytics.year, yearToDate, throughDate: yearToDate ? today.toISOString().slice(0, 10) : `${analytics.year}-12-31`, total: total.value, days: contributionDays.value,
      extraMetrics: activityMetrics, heatmapDays: daily.value ?? [],
    }, true));
  }

  if (month.value && month.value.contributions > 0) {
    const average = month.value.averageMonthlyContributions;
    const averageText = average === null ? "" : ` The average month was ${Math.round(average).toLocaleString()} contributions.`;
    slides.push(slide("contributions", "contributions", `${month.value.label} was your busiest month`, `${month.value.contributions.toLocaleString()} contributions were recorded in ${month.value.label}.${averageText}`, [metricRef("mostActiveMonth", "Busiest month", month.value, month)], {
      layout: "rhythm", months: monthly.value ?? [], streak: get<NonNullable<AnalyticsReport["metrics"]["longestStreak"]["value"]>>("longestStreak").value,
      activeDays: contributionDays.value, averageMonthlyContributions: average,
    }, true));
  }

  const hasPeakDay = Boolean(peak.value && peak.value.contributions > 0);
  slides.push(slide("peak-day", "peak_moment", hasPeakDay ? `${peak.value!.date} was your peak day` : "Your peak day", hasPeakDay ? `${peak.value!.weekday} brought ${peak.value!.contributions.toLocaleString()} GitHub contributions.` : "No positive contribution day was available in this calendar.", hasPeakDay ? [metricRef("peakDay", "Peak day", peak.value!, peak)] : [], { layout: "peak", peakDay: peak.value }, hasPeakDay, "No positive contribution day was available."));

  const identityReveal = buildIdentityReveal(analytics, login);
  slides.push(slide("developer-identity", "developer_personality", "Your coding identities", "Your activity, commit timing and language mix.", [], { layout: "identity-reveal", identityReveal }, true));
  slides.push(slide("coding-dna", "coding_dna", "Your coding DNA", "A compact profile of the calculated activity dimensions. Unavailable dimensions stay empty.", dna.value ? [metricRef("codingDna", "Coding DNA", dna.value, dna)] : [], { layout: "dna", dimensions: dna.value?.dimensions ?? [] }, Boolean(dna.value), "Not enough data to build a coding profile."));
  const archetype = getDeveloperArchetype(analytics);
  slides.push(slide("developer-award", "award", archetype?.title ?? "Your developer identity", archetype?.description ?? "Insufficient activity data.", [], { layout: "award", archetypeTitle: archetype?.title, archetypeDescription: archetype?.description }, Boolean(archetype), "Not enough data to assign an archetype."));

  if (biggest.value) {
    const exact = biggest.coverage === "complete";
    slides.push(slide("repository", "repository", exact ? `${biggest.value.repositoryFullName} led your project work` : `${biggest.value.repositoryFullName} led the observed sample`, exact ? `Your most active project this year, with ${biggest.value.authoredCommitsObserved.toLocaleString()} authored commits observed. ${biggest.value.description ?? ""}`.trim() : `Your most active project in the repositories visible this year, with ${biggest.value.authoredCommitsObserved.toLocaleString()} authored commits observed in a bounded public-repository scan. ${biggest.value.description ?? ""}`.trim(), [metricRef("biggestRepository", exact ? "Biggest project" : "Observed project leader", biggest.value, biggest)], { layout: "project", repository: biggest.value }, true));
  }

  if (openSource.value) {
    const impact = openSource.value;
    const refs = [metricRef("openSourceImpact", "Open-source activity", impact, openSource)];
    const narrative = `${impact.externalRepositories} external repositories and ${impact.organizations.length} organizations appeared in the collected public search results. ${impact.pullRequestsOpened ?? "Unavailable"} pull requests opened; ${impact.mergedPullRequests ?? "Unavailable"} merged. Results may be partial.`;
    slides.push(slide("open-source", "open_source", "Your open-source journey", narrative, refs, { layout: "opensource", externalRepositories: impact.externalRepositories, organizations: impact.organizations, repositories: impact.repositories, pullRequestsOpened: impact.pullRequestsOpened, mergedPullRequests: impact.mergedPullRequests }, impact.externalRepositories > 0 || impact.pullRequestsOpened !== null, "No external contribution records were available."));
  }

  const discoveryNotes: string[] = [];
  const days = daily.value ?? [];
  if (days.length) {
    const weekend = days.filter((day) => day.weekday === 0 || day.weekday === 6).reduce((sum, day) => sum + day.count, 0);
    const weekdays = days.filter((day) => day.weekday !== 0 && day.weekday !== 6).reduce((sum, day) => sum + day.count, 0);
    if (weekend > weekdays) discoveryNotes.push(`${weekend.toLocaleString()} contributions fell on weekends, more than the ${weekdays.toLocaleString()} recorded on weekdays.`);
  }
  const languageRows = languages.value ?? [];
  if (languageRows.length > 1) discoveryNotes.push(`${languageRows[0].name} makes up ${(languageRows[0].share * 100).toFixed(1)}% of current language bytes in the included public repositories.`);
  if (discoveryNotes.length) slides.push(slide("discovery", "discovery", "One pattern stood out", discoveryNotes.join(" "), languages.value ? [metricRef("topLanguages", "Language mix", languages.value, languages)] : [], { layout: "discovery", observations: discoveryNotes }, true));

  let summary = "Your GitHub data for this year is too limited for a grounded one-sentence summary.";
  if (total.value !== null && contributionDays.value !== null) {
    const activeText = `${total.value.toLocaleString()} contributions across ${contributionDays.value} active dates`;
    const monthText = month.value ? `, led by ${month.value.label}` : "";
    const languageText = languagePersonality.value ? `, with ${languagePersonality.value.title.toLowerCase()} as the language profile` : "";
    summary = `In ${yearName}, ${login} made ${activeText}${monthText}${languageText}.`;
  }
  slides.push(slide("year-in-one-sentence", "closing", "Your year in one sentence", summary, [
    ...(total.value !== null ? [metricRef("totalContributions", "Contributions", total.value, total)] : []),
    ...(month.value ? [metricRef("mostActiveMonth", "Busiest month", month.value, month)] : []),
    ...(languagePersonality.value ? [metricRef("languagePersonality", "Language personality", languagePersonality.value, languagePersonality)] : []),
  ], { layout: "closing", yearToDate, portrait: {
    year: analytics.year, archetype: archetype?.title ?? null, archetypeDescription: archetype?.description ?? null,
    commits: authoredCommits.value, repositories: get<number>("publicOwnedRepositoryCount").value,
    pullRequests: collaboration.value?.pullRequestsOpened ?? null, contributions: total.value,
    language: languages.value?.[0] ?? null, peakMonth: month.value,
    streak: get<NonNullable<AnalyticsReport["metrics"]["longestStreak"]["value"]>>("longestStreak").value,
    dimensions: dna.value?.dimensions ?? [], summary
  } }, total.value !== null && contributionDays.value !== null, "A calendar total and active-day count are required for a grounded summary."));

  return { schemaVersion: 1, year: analytics.year, generatedAt: new Date().toISOString(), slides };
}
