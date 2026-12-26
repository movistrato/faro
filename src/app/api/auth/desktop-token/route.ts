import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createDesktopAuthHandoffCode } from "@/lib/desktop-auth-handoff";

/**
 * POST /api/auth/desktop-token
 *
 * Called by Chrome after a successful OAuth login on the desktop flow.
 * Returns an encrypted, short-lived handoff code bound to the Tauri PKCE
 * challenge. The Clerk ticket itself never travels through the custom URI.
 *
 * Security: Only callable by an already-authenticated user (auth() guard).
 */
const requestSchema = z.object({
  codeChallenge: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid PKCE challenge" },
      { status: 400 },
    );
  }

  const encryptionSecret = process.env.CLERK_SECRET_KEY;
  if (!encryptionSecret) {
    console.error("[desktop-auth] CLERK_SECRET_KEY is not configured");
    return NextResponse.json(
      { error: "Desktop authentication is not configured" },
      { status: 500 },
    );
  }

  const client = await clerkClient();
  const signInToken = await client.signInTokens.createSignInToken({
    userId,
    expiresInSeconds: 120, // 2 minutes — plenty of time to bounce to Tauri
  });
  const code = createDesktopAuthHandoffCode(
    signInToken.token,
    parsed.data.codeChallenge,
    encryptionSecret,
    Date.now() + 120_000,
  );

  return NextResponse.json(
    { code },
    { headers: { "Cache-Control": "no-store" } },
  );
}
