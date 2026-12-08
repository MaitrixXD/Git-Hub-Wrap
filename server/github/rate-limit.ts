export function rateLimitDetails(headers: Headers) {
  const remainingValue = headers.get("x-ratelimit-remaining");
  const resetValue = headers.get("x-ratelimit-reset");
  const retryAfter = headers.get("retry-after");
  const remaining = remainingValue && /^\d+$/.test(remainingValue) ? Number(remainingValue) : null;
  const resetAt = resetValue && /^\d+$/.test(resetValue) ? new Date(Number(resetValue) * 1000).toISOString() : null;
  const retryAt = retryAfter && /^\d+$/.test(retryAfter) ? new Date(Date.now() + Number(retryAfter) * 1000).toISOString() : resetAt;
  return { remaining, resetAt, retryAt };
}

export function isRateLimited(status: number, headers: Headers) {
  return status === 429 || (status === 403 && (headers.get("x-ratelimit-remaining") === "0" || headers.has("retry-after")));
}
