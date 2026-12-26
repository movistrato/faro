"use client";
import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useTranslations } from "next-intl";
import { Loader2, Check } from "lucide-react";
import { isValidDesktopAuthChallenge } from "@/lib/desktop-auth-pkce";

/**
 * MobileAuthComplete — Landing page after successful Google OAuth in Chrome (desktop flow).
 *
 * Flow:
 * 1. Chrome finishes OAuth → Clerk redirects here (redirectUrlComplete)
 * 2. User is now signed in within Chrome
 * 3. We request a PKCE-bound handoff code from the server
 * 4. We bounce to Tauri via deep link with the non-bearer code
 * 5. Tauri redeems the code with its stored PKCE verifier
 */
export default function MobileAuthCompletePage() {
  const t = useTranslations("MobileAuthComplete");
  const { isSignedIn, isLoaded } = useUser();
  const [bounced, setBounced] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;

    const params = new URLSearchParams(window.location.search);
    const isDesktop = params.get("desktop") === "true";
    const codeChallenge = params.get("code_challenge");

    if (!isDesktop) {
      window.location.href = "/learn";
      return;
    }

    if (!codeChallenge || !isValidDesktopAuthChallenge(codeChallenge)) {
      window.location.href = "/sign-in";
      return;
    }

    if (!isSignedIn) {
      window.location.href = "/sign-in";
      return;
    }

    const getDesktopToken = async () => {
      try {
        const res = await fetch("/api/auth/desktop-token", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ codeChallenge }),
        });

        if (!res.ok) throw new Error("Failed to create desktop handoff");

        const { code } = await res.json();
        window.location.href = `myduolingo://desktop-auth?code=${encodeURIComponent(code)}`;
        setBounced(true);
      } catch (err) {
        console.error("[MobileAuthComplete] Token error:", err);
        window.location.href = "/sign-in";
      }
    };

    getDesktopToken();
  }, [isLoaded, isSignedIn]);

  if (bounced) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-900 flex-col gap-4 p-6 text-center">
        <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center mb-2">
          <Check className="h-8 w-8 text-[#58CC02]" strokeWidth={3} />
        </div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">
          {t("success_title")}
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-bold max-w-xs">
          {t("success_close")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-900 flex-col gap-4 p-6 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-[#58CC02]" />
      <p className="text-slate-500 dark:text-slate-400 font-bold">
        {t("loading")}
      </p>
    </div>
  );
}
