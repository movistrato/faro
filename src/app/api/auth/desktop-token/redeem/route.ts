import { NextResponse } from "next/server";
import { z } from "zod";
import { redeemDesktopAuthHandoffCode } from "@/lib/desktop-auth-handoff";

export const runtime = "nodejs";

const requestSchema = z.object({
  code: z.string().min(32).max(4096),
  verifier: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});

export async function POST(request: Request) {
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
      { error: "Invalid handoff credentials" },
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

  const token = redeemDesktopAuthHandoffCode(
    parsed.data.code,
    parsed.data.verifier,
    encryptionSecret,
  );
  if (!token) {
    return NextResponse.json(
      { error: "Invalid or expired handoff" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { token },
    { headers: { "Cache-Control": "no-store" } },
  );
}
