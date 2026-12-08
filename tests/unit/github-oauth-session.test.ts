import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { createSessionCookie, getSessionFromCookies } from "@/server/auth/github-oauth";

describe("encrypted GitHub session cookie", () => {
  afterEach(() => {
    delete process.env.TOKEN_ENCRYPTION_KEY;
  });

  it("keeps the OAuth token encrypted in a stateless HttpOnly session cookie", async () => {
    process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64url");
    const token = "gho-this-is-a-test-token";
    const profile = { id: 123, login: "octo", name: "Octo", avatar_url: "https://avatars.example/octo", html_url: "https://github.com/octo" };
    const encrypted = await createSessionCookie(token, profile, ["read:user"]);
    expect(encrypted).not.toContain(token);
    expect(encrypted.split(".")).toHaveLength(5);
    const session = await getSessionFromCookies({ get: () => ({ value: encrypted }) } as never);
    expect(session).toMatchObject({ token, profile, scopes: ["read:user"] });
  });

  it("rejects tampered or oversized session cookies", async () => {
    process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64url");
    const tampered = await getSessionFromCookies({ get: () => ({ value: "invalid" }) } as never);
    const oversized = await getSessionFromCookies({ get: () => ({ value: "x".repeat(5000) }) } as never);
    expect(tampered).toBeNull();
    expect(oversized).toBeNull();
  });
});
