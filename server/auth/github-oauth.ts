import "server-only";
import { createHash, hkdfSync, randomBytes } from "node:crypto";
import { CompactEncrypt, EncryptJWT, compactDecrypt, jwtDecrypt } from "jose";
import type { NextRequest } from "next/server";
import type { ReadonlyRequestCookies } from "next/dist/server/web/spec-extension/adapters/request-cookies";
import { NextResponse } from "next/server";
import type { GitHubSessionProfile } from "@/shared/types/github";

const STATE_COOKIE = "cw_oauth_state";
const TOKEN_COOKIE = "cw_github_session";
const STATE_TTL_SECONDS = 600;
const SESSION_TTL_SECONDS = 60 * 60 * 12;
const REQUIRED_SCOPE = "read:user";
type GitHubProfile = {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
};

function appUrl() {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error("APP_URL_INVALID"); }
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") throw new Error("APP_URL_MUST_USE_HTTPS");
  return url.origin;
}

function credentials() {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) throw new Error("GITHUB_OAUTH_NOT_CONFIGURED");
  return { clientId, clientSecret };
}

function deriveKey(context: string) {
  const raw = process.env.TOKEN_ENCRYPTION_KEY?.trim();
  if (!raw) throw new Error("SESSION_KEY_NOT_CONFIGURED");
  const secret = Buffer.from(raw, "base64url");
  if (secret.byteLength !== 32) throw new Error("SESSION_KEY_INVALID");
  return new Uint8Array(hkdfSync("sha256", secret, Buffer.from("codewrapped-v1"), Buffer.from(context), 32));
}

function stateEncryptionKey() { return deriveKey("oauth-state-encryption"); }
function sessionEncryptionKey() { return deriveKey("session-cookie-encryption"); }

function cookieOptions(maxAge: number) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge };
}

export function validateGitHubProfileUrl(input: string): { username: string; canonicalUrl: string } | null {
  if (input.length > 300) return null;
  let url: URL;
  try { url = new URL(input.trim().startsWith("http") ? input.trim() : `https://${input.trim()}`); } catch { return null; }
  if (url.protocol !== "https:" || !["github.com", "www.github.com"].includes(url.hostname.toLowerCase()) || url.port || url.search || url.hash || url.username || url.password) return null;
  const path = url.pathname.replace(/^\/+|\/+$/g, "");
  const parts = path.split("/");
  if (parts.length !== 1 || !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(parts[0]) || parts[0].includes("--")) return null;
  const username = parts[0];
  return { username, canonicalUrl: `https://github.com/${username}` };
}

export async function fetchGitHubProfile(username: string): Promise<GitHubProfile | null> {
  const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "CodeWrapped" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    if (response.status === 403 || response.status === 429) throw new Error("GITHUB_RATE_LIMITED");
    throw new Error("GITHUB_PROFILE_UNAVAILABLE");
  }
  const data = await response.json() as Partial<GitHubProfile>;
  if (typeof data.id !== "number" || typeof data.login !== "string" || typeof data.avatar_url !== "string" || typeof data.html_url !== "string") throw new Error("GITHUB_RESPONSE_INVALID");
  return { id: data.id, login: data.login, name: typeof data.name === "string" ? data.name : null, avatar_url: data.avatar_url, html_url: data.html_url };
}

export async function validateAuthorizationProfile(username: string) {
  const profile = await fetchGitHubProfile(username);
  return profile;
}

export function authErrorPath(code: string) {
  const allowed = new Set(["not_configured", "invalid_profile", "profile_not_found", "rate_limited", "profile_unavailable", "oauth_failed", "cancelled", "state_invalid", "identity_mismatch", "scope_missing", "session_unavailable"]);
  return `/connect?error=${allowed.has(code) ? code : "oauth_failed"}`;
}

export async function beginOAuth(username: string, year = new Date().getUTCFullYear()) {
  const { clientId } = credentials();
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const authState = await new EncryptJWT({ username, verifier, year })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setJti(state)
    .setIssuedAt()
    .setExpirationTime(`${STATE_TTL_SECONDS}s`)
    .encrypt(stateEncryptionKey());
  const callback = `${appUrl()}/api/auth/github/callback`;
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", callback);
  authorize.searchParams.set("scope", REQUIRED_SCOPE);
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "S256");
  authorize.searchParams.set("login", username);
  return { authorize, authState };
}

export async function completeOAuth(request: NextRequest, code: string, state: string) {
  const cookieValue = request.cookies.get(STATE_COOKIE)?.value;
  if (!cookieValue || !state || state.length > 256) throw new Error("OAUTH_STATE_INVALID");
  const { payload } = await jwtDecrypt(cookieValue, stateEncryptionKey(), { keyManagementAlgorithms: ["dir"] });
  if (payload.jti !== state || typeof payload.username !== "string" || typeof payload.verifier !== "string") throw new Error("OAUTH_STATE_INVALID");
  const year = typeof payload.year === "number" && Number.isInteger(payload.year) && payload.year >= 2008 && payload.year <= new Date().getUTCFullYear() ? payload.year : new Date().getUTCFullYear();

  const { clientId, clientSecret } = credentials();
  const exchange = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "CodeWrapped" },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: `${appUrl()}/api/auth/github/callback`, code_verifier: payload.verifier }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!exchange.ok) throw new Error("OAUTH_EXCHANGE_FAILED");
  const tokenData = await exchange.json() as { access_token?: string; scope?: string; error?: string };
  if (!tokenData.access_token || tokenData.error) throw new Error("OAUTH_EXCHANGE_FAILED");
  const userResponse = await fetch("https://api.github.com/user", {
    headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${tokenData.access_token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "CodeWrapped" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!userResponse.ok) throw new Error(userResponse.status === 403 || userResponse.status === 429 ? "GITHUB_RATE_LIMITED" : "OAUTH_IDENTITY_FAILED");
  const profile = await userResponse.json() as Partial<GitHubProfile>;
  if (typeof profile.id !== "number" || typeof profile.login !== "string" || typeof profile.avatar_url !== "string" || typeof profile.html_url !== "string") throw new Error("OAUTH_IDENTITY_FAILED");
  if (profile.login.toLowerCase() !== (payload.username as string).toLowerCase()) throw new Error("OAUTH_IDENTITY_MISMATCH");
  const rawScopes = userResponse.headers.get("x-oauth-scopes") ?? exchange.headers.get("x-oauth-scopes") ?? tokenData.scope ?? "";
  const tokenScopes = new Set(rawScopes.split(/[ ,]+/).filter(Boolean));
  // GitHub Apps (ghu_ tokens) use fine-grained permissions instead of OAuth scopes and return an empty scope header/field even when /user succeeds.
  const isGitHubAppToken = tokenData.access_token.startsWith("ghu_") || (tokenScopes.size === 0 && (clientId.startsWith("Iv") || clientId.startsWith("Ov")));
  if (!isGitHubAppToken && !tokenScopes.has(REQUIRED_SCOPE)) throw new Error("OAUTH_SCOPE_MISSING");
  const grantedScopes = tokenScopes.size > 0 ? Array.from(tokenScopes) : [REQUIRED_SCOPE];
  return {
    token: tokenData.access_token,
    year,
    profile: { id: profile.id, login: profile.login, name: typeof profile.name === "string" ? profile.name : null, avatar_url: profile.avatar_url, html_url: profile.html_url },
    scopes: grantedScopes,
  };
}

export async function createSessionCookie(token: string, profile: GitHubProfile, scopes: string[]) {
  const payload = JSON.stringify({ token, profile, scopes, expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000 });
  const encrypted = await new CompactEncrypt(new TextEncoder().encode(payload))
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .encrypt(sessionEncryptionKey());
  return encrypted;
}

export async function getSessionFromCookies(cookieStore: Pick<ReadonlyRequestCookies, "get">) {
  const value = cookieStore.get(TOKEN_COOKIE)?.value;
  if (!value) return null;
  try {
    if (value.length > 4096) return null;
    const { plaintext } = await compactDecrypt(value, sessionEncryptionKey(), { keyManagementAlgorithms: ["dir"] });
    const payload = JSON.parse(new TextDecoder().decode(plaintext)) as { token: string; profile: GitHubSessionProfile; scopes: string[]; expiresAt: number };
    if (typeof payload.expiresAt !== "number" || payload.expiresAt <= Date.now()) return null;
    return payload;
  } catch { return null; }
}

export function setSessionCookie(response: NextResponse, value: string) {
  response.cookies.set(TOKEN_COOKIE, value, cookieOptions(SESSION_TTL_SECONDS));
  response.cookies.delete(STATE_COOKIE);
  response.headers.set("Cache-Control", "no-store");
}

export function clearAuthCookies(response: NextResponse) {
  response.cookies.delete(TOKEN_COOKIE);
  response.cookies.delete(STATE_COOKIE);
  response.headers.set("Cache-Control", "no-store");
}

export async function disconnectSession(value?: string) {
  if (!value || value.length > 4096) return false;
  try {
    const { plaintext } = await compactDecrypt(value, sessionEncryptionKey(), { keyManagementAlgorithms: ["dir"] });
    const payload = JSON.parse(new TextDecoder().decode(plaintext)) as { token?: unknown; expiresAt?: unknown };
    if (typeof payload.token !== "string" || typeof payload.expiresAt !== "number" || payload.expiresAt <= Date.now()) return false;
    const { clientId, clientSecret } = credentials();
    const response = await fetch(`https://api.github.com/applications/${encodeURIComponent(clientId)}/grant`, {
      method: "DELETE",
      headers: { Accept: "application/vnd.github+json", Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "CodeWrapped", "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: payload.token }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export { TOKEN_COOKIE, STATE_COOKIE, REQUIRED_SCOPE };
