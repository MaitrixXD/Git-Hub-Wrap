import type { AnalyticsReport, MetricAvailability } from "@/shared/types/analytics";

export type StorySlideType = "opening" | "year_summary" | "contributions" | "peak_moment" | "active_time" | "language_personality" | "developer_personality" | "coding_dna" | "award" | "open_source" | "collaboration" | "repository" | "repository_achievements" | "first_last_commit" | "discovery" | "closing";
export type StoryMetric = { id: string; label: string; value: unknown; metric: MetricAvailability<unknown> };
export type StorySlide = {
  id: string;
  type: StorySlideType;
  headline: string;
  narrative: string;
  metrics: StoryMetric[];
  visualizationData: Record<string, unknown> | null;
  displayEligibility: { eligible: boolean; reason?: string };
};
export type GeneratedStory = { schemaVersion: 1; year: number; generatedAt: string; slides: StorySlide[] };

export type StoryGenerationInput = { analytics: AnalyticsReport; login: string };
