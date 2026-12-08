export class GitHubApiError extends Error {
  constructor(
    message: string,
    readonly code: "rate_limited" | "unauthorized" | "unavailable" | "graphql_error",
    readonly retryAt: string | null = null,
    readonly remaining: number | null = null,
  ) {
    super(message);
    this.name = "GitHubApiError";
  }
}
