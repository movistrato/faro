"use client";
import { useEffect, useRef } from "react";
import { useSignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { consumeDesktopAuthVerifier } from "@/lib/desktop-auth-pkce";

/**
 * DesktopAuth — Runs inside the Tauri WebView after receiving the deep link.
 *
 * Flow:
 * 1. NativeBridge catches myduolingo://desktop-auth?code=xxx
 * 2. Navigates WebView to /desktop-auth?code=xxx
 * 3. This page redeems the code with its PKCE verifier
 * 4. Clerk creates a new session in the Tauri WebView context
 * 5. Redirects to /learn
 */
export default function DesktopAuthPage() {
  const t = useTranslations("DesktopAuth");
  const { signIn, setActive, isLoaded } = useSignIn();
  const router = useRouter();
  const authStarted = useRef(false);

  useEffect(() => {
    if (!isLoaded || !signIn || !setActive || authStarted.current) return;
    authStarted.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const verifier = consumeDesktopAuthVerifier();
    window.history.replaceState(window.history.state, "", "/desktop-auth");

    if (!code || !verifier) {
      console.error("[DesktopAuth] Missing handoff code or verifier");
      router.replace("/sign-in");
      return;
    }

    const authenticate = async () => {
      try {
        const response = await fetch("/api/auth/desktop-token/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, verifier }),
          cache: "no-store",
        });
        if (!response.ok)
          throw new Error("Desktop handoff could not be redeemed");

        const { token } = await response.json();
        const result = await signIn.create({
          strategy: "ticket",
          ticket: token,
        });

        if (result.status === "complete" && result.createdSessionId) {
          await setActive({ session: result.createdSessionId });
          router.replace("/learn");
        } else {
          console.error(
            "[DesktopAuth] Unexpected sign-in status:",
            result.status,
          );
          router.replace("/sign-in");
        }
      } catch (err) {
        console.error("[DesktopAuth] Authentication failed:", err);
        router.replace("/sign-in");
      }
    };

    authenticate();
  }, [isLoaded, signIn, setActive, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-900 flex-col gap-4">
      <Loader2 className="h-8 w-8 animate-spin text-green-500" />
      <p className="text-slate-500 dark:text-slate-400 font-bold">
        {t("authenticating")}
      </p>
    </div>
  );
}
