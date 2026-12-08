import "server-only";
import { githubRest } from "@/server/github/client";
import { GitHubApiError } from "@/server/github/errors";
import type { CoverageItem, NormalizedActivityItem, NormalizedCommit, NormalizedRepository } from "@/shared/types/github";

const PER_PAGE = 100;
const MAX_SEARCH_PAGES = 3;
const MAX_COMMIT_REPOSITORIES = 20;
const MAX_COMMIT_PAGES_PER_REPOSITORY = 2;

type SearchIssue = { id: number; number: number; title: string; html_url: string; repository_url: string; created_at: string; closed_at: string | null; state: string; state_reason?: string | null; pull_request?: { url: string } };
type SearchResult = { total_count: number; incomplete_results: boolean; items: SearchIssue[] };
type RestCommit = { sha: string; html_url: string; commit: { message: string; author: { date: string } | null }; author: { login: string } | null };

function boundedNext(link: string | null, pathPrefix: string) {
  if (!link) return null;
  for (const segment of link.split(",")) {
    const match = segment.match(/<([^>]+)>;\s*rel="([^"]+)"/);
    if (match?.[2] === "next") {
      const next = new URL(match[1]);
      if (next.origin !== "https://api.github.com" || !(next.pathname === pathPrefix || next.pathname.startsWith(`${pathPrefix.replace(/\/$/, "")}/`))) throw new GitHubApiError("Unexpected GitHub pagination URL.", "unavailable");
      return next.toString();
    }
  }
  return null;
}

function itemUrl(value: string) {
  return value.replace("https://api.github.com/repos/", "https://github.com/");
}

function toActivityItem(issue: SearchIssue, kind: "pull_request" | "issue", merged: boolean): NormalizedActivityItem {
  const repositoryFullName = issue.repository_url.split("/repos/")[1] ?? "";
  return { id: issue.id, number: issue.number, kind, title: issue.title, url: issue.html_url, repositoryFullName, repositoryUrl: itemUrl(issue.repository_url), createdAt: issue.created_at, closedAt: issue.closed_at, merged };
}

export async function searchAuthoredItems(input: { login: string; year: number; kind: "pull_request" | "issue"; merged?: boolean; token: string }) {
  const typeQuery = input.kind === "pull_request" ? "is:pr" : "is:issue -is:pr";
  const dateQuery = input.merged ? `merged:${input.year}-01-01..${input.year}-12-31` : `created:${input.year}-01-01..${input.year}-12-31`;
  const mergedQuery = input.merged ? " is:merged" : "";
  const query = `author:${input.login} ${dateQuery} ${typeQuery}${mergedQuery}`;
  const firstUrl = new URL("https://api.github.com/search/issues");
  firstUrl.searchParams.set("q", query);
  firstUrl.searchParams.set("per_page", String(PER_PAGE));
  firstUrl.searchParams.set("page", "1");
  let url: string | null = firstUrl.toString();
  let pages = 0;
  let total: number | null = null;
  let incomplete = false;
  const items: NormalizedActivityItem[] = [];
  while (url && pages < MAX_SEARCH_PAGES) {
    const response = await githubRest<SearchResult>(url, input.token);
    pages += 1;
    total = response.data.total_count;
    incomplete ||= response.data.incomplete_results;
    items.push(...response.data.items.map((item) => toActivityItem(item, input.kind, input.merged ?? false)));
    url = boundedNext(response.headers.get("link"), "/search/issues");
  }
  const capped = Boolean(url) || (total !== null && total > 1000) || incomplete;
  const coverage: CoverageItem = { state: capped ? "partial" : "complete", source: "github_rest", note: `${pages} search pages fetched; total_count comes from GitHub search. Result objects are capped at ${MAX_SEARCH_PAGES * PER_PAGE} and GitHub search has a 1,000-result pagination ceiling.`, observedPages: pages, truncated: capped };
  return { total, items, coverage };
}

async function mapConcurrent<T, R>(items: T[], limit: number, operation: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let index = 0;
  async function worker() {
    while (true) {
      const current = index++;
      if (current >= items.length) return;
      results[current] = await operation(items[current]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

export async function collectAuthoredCommits(input: { login: string; year: number; repositories: NormalizedRepository[]; token: string }) {
  const eligible = input.repositories.filter((repository) => !repository.fork).slice(0, MAX_COMMIT_REPOSITORIES);
  let failures = 0;
  let rateLimited = false;
  const commitPages = await mapConcurrent(eligible, 4, async (repository) => {
    const [owner, repo] = repository.fullName.split("/");
    let url: string | null = new URL(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits`, "https://api.github.com").toString();
    const parsed = new URL(url);
    parsed.searchParams.set("author", input.login);
    parsed.searchParams.set("since", `${input.year}-01-01T00:00:00Z`);
    parsed.searchParams.set("until", `${input.year}-12-31T23:59:59Z`);
    parsed.searchParams.set("per_page", String(PER_PAGE));
    url = parsed.toString();
    const rows: NormalizedCommit[] = [];
    let page = 0;
    let hasMore = false;
    try {
      while (url && page < MAX_COMMIT_PAGES_PER_REPOSITORY) {
        const response = await githubRest<RestCommit[]>(url, input.token);
        page += 1;
        rows.push(...response.data.filter((commit) => commit.commit.author?.date).map((commit) => ({
          sha: commit.sha,
          repositoryFullName: repository.fullName,
          repositoryUrl: repository.url,
          url: commit.html_url,
          authoredAt: commit.commit.author!.date,
          message: commit.commit.message.split("\n")[0].slice(0, 240),
        })));
        url = boundedNext(response.headers.get("link"), `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits`);
      }
      hasMore = Boolean(url);
      return { rows, complete: !hasMore, rateLimited: false };
    } catch (error) {
      if (error instanceof GitHubApiError && error.code === "rate_limited") return { rows, complete: false, rateLimited: true };
      return { rows, complete: false, rateLimited: false };
    }
  });
  const commits = commitPages.flatMap((page) => page.rows).sort((a, b) => a.authoredAt.localeCompare(b.authoredAt) || a.sha.localeCompare(b.sha));
  failures = commitPages.filter((page) => !page.complete).length;
  rateLimited = commitPages.some((page) => page.rateLimited);
  const complete = eligible.length === input.repositories.filter((repository) => !repository.fork).length && failures === 0;
  const coverage: CoverageItem = {
    state: complete ? "complete" : commits.length ? "partial" : "unavailable",
    source: "github_rest",
    note: `${eligible.length} public repositories scanned, up to ${MAX_COMMIT_PAGES_PER_REPOSITORY} pages each (${PER_PAGE} commits/page); ${failures} repositories incomplete.${rateLimited ? " GitHub rate limit reached." : ""} This is GitHub's author filter, not proof that every commit was authored by the person associated with the account.`,
    observedPages: commitPages.reduce((sum, page) => sum + page.rows.length, 0),
    truncated: !complete,
  };
  return { total: commits.length, items: commits, coverage, rateLimited };
}
