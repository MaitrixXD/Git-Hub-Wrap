import "server-only";
import { githubRest } from "@/server/github/client";
import { GitHubApiError } from "@/server/github/errors";
import type { NormalizedRepository } from "@/shared/types/github";

type RestRepository = {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  owner: { login: string };
  created_at: string;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  archived: boolean;
  fork: boolean;
};

export type PageResult = { repositories: NormalizedRepository[]; next: string | null; remaining: number | null; resetAt: string | null };

export function getNextPage(linkHeader: string | null, allowedPathPrefix = "/users/") {
  if (!linkHeader) return null;
  for (const segment of linkHeader.split(",")) {
    const match = segment.match(/<([^>]+)>;\s*rel="([^"]+)"/);
    if (match?.[2] === "next") {
      const next = new URL(match[1]);
      if (next.origin !== "https://api.github.com" || !(next.pathname === allowedPathPrefix || next.pathname.startsWith(`${allowedPathPrefix.replace(/\/$/, "")}/`))) throw new GitHubApiError("Unexpected GitHub pagination URL.", "unavailable");
      return next.toString();
    }
  }
  return null;
}

export async function listPublicRepositoryPage(username: string, token: string, url?: string): Promise<PageResult> {
  const endpoint = url ?? `/users/${encodeURIComponent(username)}/repos?type=owner&sort=updated&direction=desc&per_page=100&page=1`;
  const result = await githubRest<RestRepository[]>(endpoint, token);
  const repositories = result.data.map((repo) => ({
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    description: repo.description,
    url: repo.html_url,
    ownerLogin: repo.owner.login,
    isOwned: repo.owner.login.toLowerCase() === username.toLowerCase(),
    createdAt: repo.created_at,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    primaryLanguage: repo.language,
    languages: [],
    archived: repo.archived,
    fork: repo.fork,
  }));
  return { repositories, next: getNextPage(result.headers.get("link"), `/users/${encodeURIComponent(username)}/repos`), remaining: result.rateLimit.remaining, resetAt: result.rateLimit.resetAt };
}

export async function getRepositoryLanguages(owner: string, repo: string, token: string) {
  const result = await githubRest<Record<string, number>>(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`, token);
  return Object.entries(result.data).map(([name, bytes]) => ({ name, bytes })).sort((a, b) => b.bytes - a.bytes);
}
