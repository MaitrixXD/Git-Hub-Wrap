import "server-only";
import type { GitHubCollection, CoverageItem, NormalizedContributionDay } from "@/shared/types/github";
import type { MetricAvailability, MonthValue, PeakDayValue, StreakValue } from "@/shared/types/analytics";

const VERSION = "1.0.0" as const;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function result<T>(value: T | null, coverage: CoverageItem, definition: string, note?: string): MetricAvailability<T> {
  return { status: value === null ? "unavailable" : "available", value, source: coverage.state === "unavailable" ? null : coverage.source, coverage: coverage.state, definition, calculationVersion: VERSION, note: note ?? coverage.note };
}

export function calculateLongestStreak(days: NormalizedContributionDay[]): StreakValue | null {
  if (!days.length) return null;
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let best: StreakValue = { days: 0, startDate: null, endDate: null };
  let currentStart = "";
  let previousTime: number | null = null;
  let currentLength = 0;

  for (const day of sorted) {
    const time = Date.parse(`${day.date}T00:00:00Z`);
    if (!Number.isFinite(time) || day.count < 0) continue;
    const isConsecutive = previousTime !== null && time - previousTime === 86_400_000;
    if (day.count > 0) {
      if (!isConsecutive || currentLength === 0) { currentStart = day.date; currentLength = 1; }
      else currentLength += 1;
      if (currentLength > best.days) best = { days: currentLength, startDate: currentStart, endDate: day.date };
    } else {
      currentLength = 0;
      currentStart = "";
    }
    previousTime = time;
  }
  return best.days ? best : { days: 0, startDate: null, endDate: null };
}

export function calculateMostActiveMonth(days: NormalizedContributionDay[], year: number): MonthValue | null {
  if (!Number.isInteger(year)) return null;
  const totals = Array.from({ length: 12 }, () => 0);
  const present = new Set<string>();
  const observedMonths = new Set<number>();
  for (const day of days) {
    if (!day.date.startsWith(`${year}-`) || !Number.isFinite(day.count) || day.count < 0) continue;
    const month = Number(day.date.slice(5, 7));
    if (month < 1 || month > 12) continue;
    totals[month - 1] += day.count;
    present.add(day.date);
    observedMonths.add(month);
  }
  if (!present.size) return null;
  const max = Math.max(...totals);
  const month = totals.indexOf(max);
  const average = totals.reduce((sum, value) => sum + value, 0) / observedMonths.size;
  return { month: month + 1, label: MONTHS[month], contributions: max, averageMonthlyContributions: average, ratioToAverage: average > 0 ? max / average : null };
}

export function calculatePeakDay(days: NormalizedContributionDay[], year: number): PeakDayValue | null {
  const candidates = days.filter((day) => day.date.startsWith(`${year}-`) && Number.isFinite(day.count) && day.count >= 0);
  if (!candidates.length) return null;
  const sorted = [...candidates].sort((a, b) => b.count - a.count || a.date.localeCompare(b.date));
  const peak = sorted[0];
  const date = new Date(`${peak.date}T00:00:00Z`);
  return { date: peak.date, weekday: WEEKDAYS[date.getUTCDay()], contributions: peak.count };
}

export function calculateMonthlyActivity(days: NormalizedContributionDay[], year: number) {
  if (!Number.isInteger(year)) return null;
  const totals = Array.from({ length: 12 }, () => 0);
  let observed = false;
  for (const day of days) {
    if (!day.date.startsWith(`${year}-`) || !Number.isFinite(day.count) || day.count < 0) continue;
    const month = Number(day.date.slice(5, 7));
    if (month < 1 || month > 12) continue;
    totals[month - 1] += day.count;
    observed = true;
  }
  return observed ? totals.map((contributions, index) => ({ month: index + 1, label: MONTHS[index], contributions })) : null;
}

export function contributionMetrics(collection: GitHubCollection) {
  const coverage = collection.coverage.contributions;
  const days = collection.contributions.days;
  const allowedToCalculate = coverage.state !== "unavailable" && days.length > 0;
  const partialNote = coverage.state === "partial" ? "Computed from the available contribution calendar, which is partial. Treat as a lower bound." : undefined;
  const longest = allowedToCalculate ? calculateLongestStreak(days) : null;
  const activeMonth = allowedToCalculate ? calculateMostActiveMonth(days, collection.year) : null;
  const peakDay = allowedToCalculate ? calculatePeakDay(days, collection.year) : null;
  const monthlyActivity = allowedToCalculate ? calculateMonthlyActivity(days, collection.year) : null;
  return {
    totalContributions: result(collection.contributions.total, coverage, "GitHub contributionCalendar.totalContributions for the selected year. Category counts are not added because GitHub contribution categories may overlap.", partialNote),
    repositoriesContributedTo: result(collection.contributions.totalRepositoryContributions, coverage, "GitHub contributionsCollection.totalRepositoryContributions for the selected year.", partialNote),
    dailyContributions: result(coverage.state === "unavailable" ? null : days, coverage, "The daily contributionCount entries returned by GitHub contributionCalendar, restricted to the selected year.", partialNote),
    contributionDays: result(coverage.state === "unavailable" ? null : days.filter((day) => day.count > 0).length, coverage, "Count of returned calendar dates with contributionCount greater than zero.", partialNote),
    monthlyContributionDistribution: result(monthlyActivity, coverage, "Sum of returned contributionCalendar days by UTC month; each bar represents the observed contribution total for that month.", partialNote),
    longestStreak: result(longest, coverage, "Longest run of consecutive returned calendar dates where contributionCount is greater than zero. Equal-length ties keep the earliest run.", partialNote),
    mostActiveMonth: result(activeMonth, coverage, "Aggregate returned daily contribution counts by UTC calendar month; ties choose the earliest month. Average is total divided by 12 for this annual recap.", partialNote),
    peakDay: result(peakDay, coverage, "Maximum daily contributionCount; ties choose the earliest date. Weekday is derived in UTC.", partialNote),
  };
}

