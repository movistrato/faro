import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  consumeDesktopAuthVerifier,
  createDesktopAuthPkcePair,
  DESKTOP_AUTH_VERIFIER_SESSION_KEY,
  storeDesktopAuthVerifier,
} from "@/lib/desktop-auth-pkce";
import {
  createDesktopAuthHandoffCode,
  redeemDesktopAuthHandoffCode,
} from "@/lib/desktop-auth-handoff";

const secret = "test-clerk-secret";

describe("desktop OAuth handoff", () => {
  it("creates an S256 PKCE pair", async () => {
    const { verifier, challenge } = await createDesktopAuthPkcePair();

    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(challenge).toBe(
      createHash("sha256").update(verifier).digest("base64url"),
    );
  });

  it("consumes the verifier once and rejects stale storage", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    };
    const verifier = "d".repeat(43);

    storeDesktopAuthVerifier(verifier, storage, 1_000);
    expect(consumeDesktopAuthVerifier(storage, 2_000)).toBe(verifier);
    expect(consumeDesktopAuthVerifier(storage, 2_001)).toBeNull();

    values.set(
      DESKTOP_AUTH_VERIFIER_SESSION_KEY,
      JSON.stringify({ verifier, createdAt: 1_000 }),
    );
    expect(consumeDesktopAuthVerifier(storage, 601_001)).toBeNull();
  });

  it("reveals the Clerk ticket only when redeemed with its matching verifier", () => {
    const verifier = "a".repeat(43);
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const ticket = "clerk-one-time-ticket";
    const code = createDesktopAuthHandoffCode(
      ticket,
      challenge,
      secret,
      Date.now() + 120_000,
    );

    expect(code).not.toContain(ticket);
    expect(redeemDesktopAuthHandoffCode(code, verifier, secret)).toBe(ticket);
    expect(
      redeemDesktopAuthHandoffCode(code, "b".repeat(43), secret),
    ).toBeNull();
  });

  it("rejects expired or tampered handoff codes", () => {
    const verifier = "c".repeat(43);
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const code = createDesktopAuthHandoffCode(
      "clerk-one-time-ticket",
      challenge,
      secret,
      Date.now() - 1,
    );

    expect(redeemDesktopAuthHandoffCode(code, verifier, secret)).toBeNull();
    expect(
      redeemDesktopAuthHandoffCode(`${code.slice(0, -1)}x`, verifier, secret),
    ).toBeNull();
  });
});
