import "server-only";
import type { GitHubCollection, CoverageItem } from "@/shared/types/github";
import type { MetricAvailability } from "@/shared/types/analytics";

const VERSION = "1.0.0" as const;

function metric<T>(value: T | null, coverage: CoverageItem, definition: string): MetricAvailability<T> {
  return { status: value === null ? "unavailable" : "available", value, source: coverage.state === "unavailable" ? null : coverage.source, coverage: coverage.state, definition, calculationVersion: VERSION, note: coverage.note };
}

export function repositoryMetrics(collection: GitHubCollection) {
  const repositoryCoverage = collection.coverage.repositories;
  const count = collection.repositories.length;
  const top = collection.repositories.reduce<(typeof collection.repositories)[number] | null>((winner, repository) => {
    if (!winner || repository.stars > winner.stars || (repository.stars === winner.stars && repository.fullName.localeCompare(winner.fullName) < 0)) return repository;
    return winner;
  }, null);
  const topStar = top ? { name: top.fullName, url: top.url, description: top.description, primaryLanguage: top.primaryLanguage, stars: top.stars, forks: top.forks } : null;
  const topForked = collection.repositories.reduce<(typeof collection.repositories)[number] | null>((winner, repository) => {
    if (!winner || repository.forks > winner.forks || (repository.forks === winner.forks && repository.fullName.localeCompare(winner.fullName) < 0)) return repository;
    return winner;
  }, null);
  const mostForked = topForked ? { name: topForked.fullName, url: topForked.url, description: topForked.description, forks: topForked.forks, stars: topForked.stars } : null;
  const languageCoverage = collection.coverage.languages;
  return {
    publicOwnedRepositoryCount: metric(count, repositoryCoverage, "Count of repositories returned by the public owner repository endpoint. Scope excludes private and collaborator repositories under current permissions."),
    mostStarredPublicOwnedRepository: metric(topStar, repositoryCoverage, "Repository with the highest current stargazers_count among returned repositories. Ties choose lexicographically earliest full repository name; stars are a generation-time snapshot."),
    mostForkedPublicOwnedRepository: metric(mostForked, repositoryCoverage, "Repository with the highest current forks_count among returned public owned repositories; ties choose lexicographically earliest full repository name."),
    topLanguages: metric(collection.languageTotals.length ? collection.languageTotals.slice(0, 5) : null, languageCoverage, "Top five current GitHub language byte totals across included public owned repositories; not code authored during the selected year."),
    repositoryActivityRankedByYear: metric<never>(null, { state: "unavailable", source: "github_rest", note: "Authored commit scan is bounded and is calculated in the activity module." }, "Requires year-filtered user-authored commit records; ranking uses only records actually returned and is marked partial when the scan is bounded."),
  };
}

