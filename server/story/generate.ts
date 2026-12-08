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
  const commits = get<NonNullable<AnalyticsReport["metrics"]["firstLastCommit"]["value"]>>("firstLastCommit");
  const dna = get<NonNullable<AnalyticsReport["metrics"]["codingDna"]["value"]>>("codingDna");
  const openSource = get<NonNullable<AnalyticsReport["metrics"]["openSourceImpact"]["value"]>>("openSourceImpact");
  const collaboration = get<NonNullable<AnalyticsReport["metrics"]["collaboration"]["value"]>>("collaboration");
  const time = get<NonNullable<AnalyticsReport["metrics"]["activeTimeWindow"]["value"]>>("activeTimeWindow");
  const biggest = get<NonNullable<AnalyticsReport["metrics"]["biggestRepository"]["value"]>>("biggestRepository");
  const mostStarred = get<NonNullable<AnalyticsReport["metrics"]["mostStarredPublicOwnedRepository"]["value"]>>("mostStarredPublicOwnedRepository");
  const mostForked = get<NonNullable<AnalyticsReport["metrics"]["mostForkedPublicOwnedRepository"]["value"]>>("mostForkedPublicOwnedRepository");
  const newRepos = get<number>("newRepositoryCount");
  const firstNewRepo = get<NonNullable<AnalyticsReport["metrics"]["firstNewRepository"]["value"]>>("firstNewRepository");
  const personality = analytics.identity.developerPersonality;
  const languagePersonality = analytics.identity.languagePersonality;
  const award = analytics.identity.developerAward;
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

  slides.push(slide("active-time", "active_time", time.value?.dominantWindow ? `Most observed commits landed in ${time.value.buckets.find((bucket) => bucket.id === time.value?.dominantWindow)?.label ?? "one time window"}` : "Your commit-time pattern", time.value ? `Based on ${time.value.totalCommits.toLocaleString()} observed commit timestamps in ${time.value.timezone}. These timestamps describe commit timing, not hours worked.` : "Commit-time distribution was unavailable from the collected commit sample.", time.value ? [metricRef("activeTimeWindow", "Commit-time distribution", time.value, time)] : [], { layout: "time", buckets: time.value?.buckets ?? [], timezone: time.value?.timezone ?? "UTC" }, Boolean(time.value), "No commit timestamps were available."));

  slides.push(slide("language-personality", "language_personality", languagePersonality.value?.title ?? "Your language mix", languagePersonality.value?.description ?? "Your top languages from the public repositories we could inspect.", languages.value ? [metricRef("topLanguages", "Top languages", languages.value, languages)] : [], { layout: "languages", languages: languages.value ?? [] }, Boolean(languagePersonality.value && languages.value?.length), "No language data was available."));
  slides.push(slide("developer-personality", "developer_personality", personality.value?.title ?? "Your developer personality", personality.value?.description ?? "A playful label based on the activity patterns available for this year.", personality.value ? [metricRef("developerPersonality", "Developer personality", personality.value, personality)] : [], { layout: "personality" }, Boolean(personality.value), "Not enough activity data for this label."));
  slides.push(slide("coding-dna", "coding_dna", "Your coding DNA", "A compact profile of the calculated activity dimensions. Unavailable dimensions stay empty.", dna.value ? [metricRef("codingDna", "Coding DNA", dna.value, dna)] : [], { layout: "dna", dimensions: dna.value?.dimensions ?? [] }, Boolean(dna.value), "Not enough data to build a coding profile."));
  slides.push(slide("developer-award", "award", award.value?.title ?? "Your developer award", award.value?.description ?? "A playful award based on the GitHub activity available for this year.", award.value ? [metricRef("developerAward", "Award", award.value, award)] : [], { layout: "award" }, Boolean(award.value), "Not enough data to assign an award."));

  if (biggest.value) {
    const exact = biggest.coverage === "complete";
    slides.push(slide("repository", "repository", exact ? `${biggest.value.repositoryFullName} led your project work` : `${biggest.value.repositoryFullName} led the observed sample`, `${biggest.value.authoredCommitsObserved.toLocaleString()} authored commits were observed${exact ? "" : " in a bounded public-repository scan"}. ${biggest.value.description ?? ""}`.trim(), [metricRef("biggestRepository", exact ? "Biggest project" : "Observed project leader", biggest.value, biggest)], { layout: "project", repository: biggest.value }, true));
  }

  const repositoryHighlights = [
    mostStarred.value ? { kind: "Most starred", ...mostStarred.value } : null,
    mostForked.value ? { kind: "Most forked", ...mostForked.value } : null,
    firstNewRepo.value ? { kind: "First created this year", name: firstNewRepo.value.name, url: firstNewRepo.value.url, description: firstNewRepo.value.description, createdAt: firstNewRepo.value.createdAt } : null,
  ].filter((item) => item !== null);
  const achievementMetrics: StoryMetric[] = [];
  if (newRepos.value !== null) achievementMetrics.push(metricRef("newRepositoryCount", "New repositories", newRepos.value, newRepos));
  if (contributedRepositories.value !== null) achievementMetrics.push(metricRef("repositoriesContributedTo", "Repositories contributed to", contributedRepositories.value, contributedRepositories));
  if (mostStarred.value) achievementMetrics.push(metricRef("mostStarredPublicOwnedRepository", "Most starred project", mostStarred.value, mostStarred));
  if (mostForked.value) achievementMetrics.push(metricRef("mostForkedPublicOwnedRepository", "Most forked project", mostForked.value, mostForked));
  if (firstNewRepo.value) achievementMetrics.push(metricRef("firstNewRepository", "First repository created this year", firstNewRepo.value, firstNewRepo));
  if (achievementMetrics.length) slides.push(slide("repository-achievements", "repository_achievements", "Your repositories left a mark", "Repository counts and star/fork totals are current snapshots unless their description says otherwise.", achievementMetrics, { layout: "repository-achievements", highlights: repositoryHighlights, newRepositories: newRepos.value, contributedRepositories: contributedRepositories.value }, true));

  const c = collaboration.value;
  const collaborationMetrics = c ? [metricRef("collaboration", "Collaboration activity", c, collaboration)] : [];
  const collabCounts = c ? [c.pullRequestsOpened, c.pullRequestsMerged, c.pullRequestReviews, c.issuesOpened].filter((value): value is number => value !== null) : [];
  if (c && collabCounts.length) slides.push(slide("collaboration", "collaboration", "Your work reached beyond your own repos", `${c.pullRequestsOpened ?? "Some"} pull requests opened, ${c.pullRequestsMerged ?? "an unavailable number of"} merged, ${c.pullRequestReviews ?? "an unavailable number of"} reviews, and ${c.issuesOpened ?? "an unavailable number of"} issues in the collected public results. ${c.distinctExternalRepositoriesObserved} external repositories were observed.`, collaborationMetrics, { layout: "collaboration", pullRequestsOpened: c.pullRequestsOpened, pullRequestsMerged: c.pullRequestsMerged, reviews: c.pullRequestReviews, issues: c.issuesOpened, externalRepositories: c.distinctExternalRepositoriesObserved }, true));

  if (openSource.value) {
    const impact = openSource.value;
    const refs = [metricRef("openSourceImpact", "Open-source activity", impact, openSource)];
    const narrative = `${impact.externalRepositories} external repositories and ${impact.organizations.length} organizations appeared in the collected public search results. ${impact.pullRequestsOpened ?? "Unavailable"} pull requests opened; ${impact.mergedPullRequests ?? "Unavailable"} merged. Results may be partial.`;
    slides.push(slide("open-source", "open_source", "Your open-source journey", narrative, refs, { layout: "opensource", externalRepositories: impact.externalRepositories, organizations: impact.organizations, repositories: impact.repositories, pullRequestsOpened: impact.pullRequestsOpened, mergedPullRequests: impact.mergedPullRequests }, impact.externalRepositories > 0 || impact.pullRequestsOpened !== null, "No external contribution records were available."));
  }

  if (commits.value) slides.push(slide("first-last-commit", "first_last_commit", "The first and last commits we found", `Earliest observed: ${commits.value.first.authoredAt.slice(0, 10)} in ${commits.value.first.repositoryFullName}. Latest observed: ${commits.value.last.authoredAt.slice(0, 10)} in ${commits.value.last.repositoryFullName}. ${commits.coverage === "complete" ? "" : "The scan is partial, so these are observed endpoints only."}`, [metricRef("firstLastCommit", "First and last commits", commits.value, commits)], { layout: "bookends", first: commits.value.first, last: commits.value.last }, true));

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
  ], { layout: "closing", yearToDate }, total.value !== null && contributionDays.value !== null, "A calendar total and active-day count are required for a grounded summary."));

  return { schemaVersion: 1, year: analytics.year, generatedAt: new Date().toISOString(), slides };
}
