"use client";
import { useEffect, useState } from "react";
import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import { Capacitor } from "@capacitor/core";
import { LottieAnimation } from "@/components/ui/lottie-animation";
import { useTranslations } from "next-intl";

/**
 * SSO Callback Page
 *
 * In a desktop (Tauri) flow, this page runs in Chrome, processes the OAuth,
 * and then redirects to /mobile-auth-complete?desktop=true which handles the deep link.
 */
export default function SSOCallbackPage() {
  const t = useTranslations("SsoCallback");
  const [mounted, setMounted] = useState(false);
  const [targetUrl, setTargetUrl] = useState("/learn");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("desktop") === "true") {
      const completeParams = new URLSearchParams({ desktop: "true" });
      const codeChallenge = params.get("code_challenge");
      if (codeChallenge) {
        completeParams.set("code_challenge", codeChallenge);
      }
      setTargetUrl(`/mobile-auth-complete?${completeParams}`);
    }
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-900 flex-col gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-green-500 border-t-transparent" />
        <p className="text-slate-500 dark:text-slate-400 font-bold">
          {t("loading")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full min-h-screen flex-col items-center justify-center bg-white dark:bg-slate-900 z-50 fixed inset-0">
      <AuthenticateWithRedirectCallback
        signInForceRedirectUrl={targetUrl}
        signUpForceRedirectUrl={targetUrl}
        transferable={true}
      />

      <div className="relative flex flex-col items-center justify-center w-full max-w-md p-8 text-center animate-in fade-in duration-500">
        <div className="mb-6 relative">
          <div className="absolute inset-0 bg-sky-400 opacity-20 blur-3xl rounded-full scale-150 animate-pulse"></div>
          <LottieAnimation className="w-48 h-48 lg:w-64 lg:h-64 relative z-10" />
        </div>

        <h1 className="text-2xl lg:text-3xl font-black text-slate-800 tracking-tight uppercase mb-2">
          {t("authenticating")}
        </h1>

        <div className="w-16 h-1.5 bg-slate-200 rounded-full my-4 overflow-hidden">
          <div className="h-full bg-[#58CC02] rounded-full w-full origin-left animate-[progress_1s_ease-in-out_infinite]"></div>
        </div>

        <p className="text-slate-500 dark:text-slate-400 font-bold max-w-xs mx-auto">
          {t("security_message")}
        </p>

        <style jsx>{`
          @keyframes progress {
            0% {
              transform: scaleX(0);
            }
            50% {
              transform: scaleX(1);
            }
            100% {
              transform: scaleX(0);
              transform-origin: right;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
