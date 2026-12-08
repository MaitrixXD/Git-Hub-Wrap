import "server-only";
import { GitHubApiError } from "@/server/github/errors";
import { isRateLimited, rateLimitDetails } from "@/server/github/rate-limit";

export const GITHUB_API_VERSION = "2022-11-28";
const BASE_HEADERS = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": GITHUB_API_VERSION, "User-Agent": "CodeWrapped" };

export type GitHubResponse<T> = { data: T; headers: Headers; rateLimit: ReturnType<typeof rateLimitDetails> };

async function fetchWithOneRetry(url: string, init: RequestInit): Promise<Response> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(12000) });
      if (response.status >= 500 && attempt === 0) { await new Promise((resolve) => setTimeout(resolve, 250)); continue; }
      return response;
    } catch (error) {
      if (attempt === 1 || (error instanceof DOMException && error.name === "AbortError")) throw new GitHubApiError("GitHub request failed.", "unavailable");
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new GitHubApiError("GitHub request failed.", "unavailable");
}

export async function githubRest<T>(pathOrUrl: string, token: string): Promise<GitHubResponse<T>> {
  const url = pathOrUrl.startsWith("https://api.github.com/") ? pathOrUrl : `https://api.github.com${pathOrUrl}`;
  const response = await fetchWithOneRetry(url, { headers: { ...BASE_HEADERS, Authorization: `Bearer ${token}` } });
  const rateLimit = rateLimitDetails(response.headers);
  if (isRateLimited(response.status, response.headers)) throw new GitHubApiError("GitHub rate limit exceeded.", "rate_limited", rateLimit.retryAt, rateLimit.remaining);
  if (response.status === 401) throw new GitHubApiError("GitHub authorization is no longer valid.", "unauthorized");
  if (!response.ok) throw new GitHubApiError(`GitHub REST request failed (${response.status}).`, "unavailable");
  return { data: await response.json() as T, headers: response.headers, rateLimit };
}

export async function githubGraphQL<T>(query: string, variables: Record<string, unknown>, token: string): Promise<GitHubResponse<T>> {
  const response = await fetchWithOneRetry("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...BASE_HEADERS, "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ query, variables }),
  });
  const rateLimit = rateLimitDetails(response.headers);
  if (isRateLimited(response.status, response.headers)) throw new GitHubApiError("GitHub GraphQL rate limit exceeded.", "rate_limited", rateLimit.retryAt, rateLimit.remaining);
  if (response.status === 401) throw new GitHubApiError("GitHub authorization is no longer valid.", "unauthorized");
  if (!response.ok) throw new GitHubApiError(`GitHub GraphQL request failed (${response.status}).`, "unavailable");
  const payload = await response.json() as { data?: T; errors?: Array<{ message?: string; type?: string }> };
  if (payload.errors?.length) {
    const errors = payload.errors;
    if (errors.some((error) => /rate limit/i.test(error.type ?? "") || /rate limit/i.test(error.message ?? ""))) throw new GitHubApiError("GitHub GraphQL rate limit exceeded.", "rate_limited", rateLimit.retryAt, rateLimit.remaining);
    if (errors.some((error) => /resource not accessible|insufficient.*scope|must have.*permission/i.test(error.message ?? ""))) throw new GitHubApiError("GitHub did not allow a requested field.", "graphql_error");
    throw new GitHubApiError(errors[0]?.message ?? "GitHub GraphQL returned an error.", "graphql_error");
  }
  if (!payload.data) throw new GitHubApiError("GitHub GraphQL returned no data.", "unavailable");
  return { data: payload.data, headers: response.headers, rateLimit };
}
