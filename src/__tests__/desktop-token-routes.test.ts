import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@clerk/nextjs/server", () => ({
  auth: vi.fn(),
  clerkClient: vi.fn(),
}));

vi.mock("@/lib/desktop-auth-handoff", () => ({
  createDesktopAuthHandoffCode: vi.fn(),
  redeemDesktopAuthHandoffCode: vi.fn(),
}));

import { auth, clerkClient } from "@clerk/nextjs/server";
import {
  createDesktopAuthHandoffCode,
  redeemDesktopAuthHandoffCode,
} from "@/lib/desktop-auth-handoff";
import { POST as issueDesktopCode } from "@/app/api/auth/desktop-token/route";
import { POST as redeemDesktopCode } from "@/app/api/auth/desktop-token/redeem/route";

const challenge = "a".repeat(43);
const verifier = "b".repeat(43);
const code = `v1.${"c".repeat(50)}`;

function jsonRequest(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("desktop auth token routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("CLERK_SECRET_KEY", "sk_test_for_route_tests");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("requires a signed-in user before issuing a handoff code", async () => {
    vi.mocked(auth).mockResolvedValue({ userId: null } as never);

    const response = await issueDesktopCode(
      jsonRequest("http://localhost/api/auth/desktop-token", {
        codeChallenge: challenge,
      }),
    );

    expect(response.status).toBe(401);
    expect(clerkClient).not.toHaveBeenCalled();
  });

  it("issues only a PKCE-bound code for the authenticated user", async () => {
    vi.mocked(auth).mockResolvedValue({ userId: "user-1" } as never);
    vi.mocked(clerkClient).mockResolvedValue({
      signInTokens: {
        createSignInToken: vi.fn().mockResolvedValue({ token: "clerk-ticket" }),
      },
    } as never);
    vi.mocked(createDesktopAuthHandoffCode).mockReturnValue(code);

    const response = await issueDesktopCode(
      jsonRequest("http://localhost/api/auth/desktop-token", {
        codeChallenge: challenge,
      }),
    );
    const responseBody = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(responseBody).toEqual({ code });
    expect(createDesktopAuthHandoffCode).toHaveBeenCalledWith(
      "clerk-ticket",
      challenge,
      "sk_test_for_route_tests",
      expect.any(Number),
    );
  });

  it("rejects a handoff when its PKCE verifier is incorrect", async () => {
    vi.mocked(redeemDesktopAuthHandoffCode).mockReturnValue(null);

    const response = await redeemDesktopCode(
      jsonRequest("http://localhost/api/auth/desktop-token/redeem", {
        code,
        verifier,
      }),
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("returns the Clerk ticket only after successful code redemption", async () => {
    vi.mocked(redeemDesktopAuthHandoffCode).mockReturnValue("clerk-ticket");

    const response = await redeemDesktopCode(
      jsonRequest("http://localhost/api/auth/desktop-token/redeem", {
        code,
        verifier,
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ token: "clerk-ticket" });
    expect(redeemDesktopAuthHandoffCode).toHaveBeenCalledWith(
      code,
      verifier,
      "sk_test_for_route_tests",
    );
  });
});
