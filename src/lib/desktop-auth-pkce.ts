export const DESKTOP_AUTH_VERIFIER_SESSION_KEY = "faro.desktop-auth-verifier";

const DESKTOP_AUTH_VERIFIER_TTL_MS = 10 * 60 * 1000;
const verifierPattern = /^[A-Za-z0-9_-]{43}$/;
const challengePattern = /^[A-Za-z0-9_-]{43}$/;

type SessionStorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function isValidDesktopAuthVerifier(value: string): boolean {
  return verifierPattern.test(value);
}

export function isValidDesktopAuthChallenge(value: string): boolean {
  return challengePattern.test(value);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export async function createDesktopAuthPkcePair(): Promise<{
  verifier: string;
  challenge: string;
}> {
  const randomBytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const verifier = toBase64Url(randomBytes);
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );

  return {
    verifier,
    challenge: toBase64Url(new Uint8Array(digest)),
  };
}

export function storeDesktopAuthVerifier(
  verifier: string,
  storage: SessionStorageLike = window.sessionStorage,
  now: number = Date.now(),
): void {
  if (!isValidDesktopAuthVerifier(verifier)) {
    throw new Error("Invalid desktop auth verifier");
  }

  storage.setItem(
    DESKTOP_AUTH_VERIFIER_SESSION_KEY,
    JSON.stringify({ verifier, createdAt: now }),
  );
}

export function consumeDesktopAuthVerifier(
  storage: SessionStorageLike = window.sessionStorage,
  now: number = Date.now(),
): string | null {
  const storedValue = storage.getItem(DESKTOP_AUTH_VERIFIER_SESSION_KEY);
  storage.removeItem(DESKTOP_AUTH_VERIFIER_SESSION_KEY);
  if (!storedValue) return null;

  try {
    const parsed: unknown = JSON.parse(storedValue);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("verifier" in parsed) ||
      !("createdAt" in parsed) ||
      typeof parsed.verifier !== "string" ||
      typeof parsed.createdAt !== "number" ||
      !isValidDesktopAuthVerifier(parsed.verifier)
    ) {
      return null;
    }

    const age = now - parsed.createdAt;
    if (age < 0 || age > DESKTOP_AUTH_VERIFIER_TTL_MS) return null;

    return parsed.verifier;
  } catch {
    return null;
  }
}
