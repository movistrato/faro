import {
  createCipheriv,
  createDecipheriv,
  createHash,
  timingSafeEqual,
  randomBytes,
} from "node:crypto";
import {
  isValidDesktopAuthChallenge,
  isValidDesktopAuthVerifier,
} from "@/lib/desktop-auth-pkce";

interface DesktopAuthHandoffPayload {
  challenge: string;
  expiresAt: number;
  ticket: string;
}

function deriveEncryptionKey(secret: string): Buffer {
  return createHash("sha256")
    .update("faro-desktop-auth-handoff-v1\0")
    .update(secret)
    .digest();
}

export function createDesktopAuthHandoffCode(
  ticket: string,
  challenge: string,
  secret: string,
  expiresAt: number,
): string {
  if (!ticket || !secret || !isValidDesktopAuthChallenge(challenge)) {
    throw new Error("Invalid desktop auth handoff input");
  }

  const payload: DesktopAuthHandoffPayload = { ticket, challenge, expiresAt };
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveEncryptionKey(secret), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  const encryptedPayload = Buffer.concat([iv, cipher.getAuthTag(), ciphertext]);

  return `v1.${encryptedPayload.toString("base64url")}`;
}

export function redeemDesktopAuthHandoffCode(
  code: string,
  verifier: string,
  secret: string,
  now: number = Date.now(),
): string | null {
  if (
    !code.startsWith("v1.") ||
    !isValidDesktopAuthVerifier(verifier) ||
    !secret
  ) {
    return null;
  }

  const encodedPayload = code.slice(3);
  if (!/^[A-Za-z0-9_-]+$/.test(encodedPayload)) return null;

  const encryptedPayload = Buffer.from(encodedPayload, "base64url");
  if (
    encryptedPayload.length <= 28 ||
    encryptedPayload.toString("base64url") !== encodedPayload
  ) {
    return null;
  }

  try {
    const iv = encryptedPayload.subarray(0, 12);
    const authTag = encryptedPayload.subarray(12, 28);
    const ciphertext = encryptedPayload.subarray(28);
    const decipher = createDecipheriv(
      "aes-256-gcm",
      deriveEncryptionKey(secret),
      iv,
    );
    decipher.setAuthTag(authTag);

    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
    const payload: unknown = JSON.parse(plaintext);

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("ticket" in payload) ||
      !("challenge" in payload) ||
      !("expiresAt" in payload) ||
      typeof payload.ticket !== "string" ||
      typeof payload.challenge !== "string" ||
      typeof payload.expiresAt !== "number" ||
      !payload.ticket ||
      !isValidDesktopAuthChallenge(payload.challenge) ||
      payload.expiresAt <= now
    ) {
      return null;
    }

    const actualChallenge = createHash("sha256")
      .update(verifier)
      .digest("base64url");
    const expected = Buffer.from(payload.challenge);
    const actual = Buffer.from(actualChallenge);

    if (
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    ) {
      return null;
    }

    return payload.ticket;
  } catch {
    return null;
  }
}
