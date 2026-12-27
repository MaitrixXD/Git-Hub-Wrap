import { describe, expect, it } from "vitest";
import { buildIdentityReveal, identityLayout } from "@/shared/types/identity-reveal";
import type { AnalyticsReport } from "@/shared/types/analytics";

const available = <T>(value: T) => ({ status: "available", value });
const missing = { status: "unavailable", value: null };
function report(mask: number): AnalyticsReport {
  return {
    year: 2026,
    identity: {
      developerPersonality: mask & 1 ? available({ title: "The Consistent Coder", description: "Streak" }) : missing,
      languagePersonality: mask & 4 ? available({ title: "The TypeScript Enthusiast", description: "Language" }) : missing,
    },
    metrics: {
      activeTimeWindow: mask & 2 ? available({ totalCommits: 10, timezone: "UTC", dominantWindow: "night_owl", buckets: [{ id: "night_owl", label: "Night Owl (22:00–04:59)", count: 10, share: 1 }] }) : missing,
      topLanguages: mask & 4 ? available([{ name: "TypeScript", bytes: 100, share: 1 }]) : missing,
      dailyContributions: missing, contributionDays: available(0), longestStreak: missing,
    },
  } as unknown as AnalyticsReport;
}
describe("adaptive identities", () => {
  it.each(Array.from({length:8},(_,mask)=>mask))("renders only available categories for mask %i", mask => {
    const result = buildIdentityReveal(report(mask));
    const expected = ["developer", "timing", "language"].filter((_,i)=>mask & (1<<i));
    expect(result.features.map(f=>f.category)).toEqual(expected);
    expect(identityLayout(result.features.length)).toBe(["empty","single","two","three"][expected.length]);
  });
  it("preserves a valid zero-day identity and excludes missing data",()=>{
    const r=report(1);
    r.identity.developerPersonality.value!.title="The Fresh Start";
    expect(buildIdentityReveal(r).features[0].stats).toContainEqual({label:"Active days",value:"0"});
    expect(buildIdentityReveal(report(0)).features).toHaveLength(0);
  });
  it("does not infer timing from an empty commit sample",()=>{
    const r=report(2);
    r.metrics.activeTimeWindow.value!.totalCommits=0;
    expect(buildIdentityReveal(r).features).toHaveLength(0);
  });
  it("requires real language bytes",()=>{
    const r=report(4);
    r.metrics.topLanguages.value![0].bytes=0;
    expect(buildIdentityReveal(r).features).toHaveLength(0);
  });
});
