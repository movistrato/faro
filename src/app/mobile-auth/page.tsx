"use client";
import { useEffect } from "react";
import { useSignIn, useSignUp, useUser } from "@clerk/nextjs";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { isValidDesktopAuthChallenge } from "@/lib/desktop-auth-pkce";

export default function MobileAuthPage() {
  const t = useTranslations("MobileAuth");
  const { signIn, isLoaded: signInLoaded } = useSignIn();
  const { signUp, isLoaded: signUpLoaded } = useSignUp();
  const { isSignedIn, isLoaded: userLoaded } = useUser();

  useEffect(() => {
    if (!signInLoaded || !signUpLoaded || !userLoaded) return;

    const startAuth = async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const isSignUp = searchParams.get("mode") === "sign-up";
      const isDesktop = searchParams.get("desktop") === "true";
      const codeChallenge = searchParams.get("code_challenge");

      if (
        isDesktop &&
        (!codeChallenge || !isValidDesktopAuthChallenge(codeChallenge))
      ) {
        window.location.href = "/sign-in";
        return;
      }

      // If already signed in (Chrome has an active session), skip OAuth and get token
      if (isSignedIn && isDesktop) {
        const completeParams = new URLSearchParams({
          desktop: "true",
          code_challenge: codeChallenge!,
        });
        window.location.href = `${window.location.origin}/mobile-auth-complete?${completeParams}`;
        return;
      }

      // Chrome will process the OAuth normally at /sso-callback.
      const desktopParams = new URLSearchParams();
      if (isDesktop) {
        desktopParams.set("desktop", "true");
        desktopParams.set("code_challenge", codeChallenge!);
      }
      const desktopQuery = isDesktop ? `?${desktopParams}` : "";
      const redirectUrl = `${window.location.origin}/sso-callback${desktopQuery}`;
      const completeUrl = `${window.location.origin}/mobile-auth-complete${desktopQuery}`;

      try {
        if (isSignUp) {
          await signUp.authenticateWithRedirect({
            strategy: "oauth_google",
            redirectUrl,
            redirectUrlComplete: completeUrl,
          });
        } else {
          await signIn.authenticateWithRedirect({
            strategy: "oauth_google",
            redirectUrl,
            redirectUrlComplete: completeUrl,
          });
        }
      } catch (error) {
        console.error("Erro ao iniciar auth:", error);
      }
    };

    startAuth();
  }, [signInLoaded, signUpLoaded, userLoaded, isSignedIn, signIn, signUp]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-900 flex-col gap-4">
      <Loader2 className="h-8 w-8 animate-spin text-green-500" />
      <p className="text-slate-500 dark:text-slate-400 font-bold">
        {t("connecting")}
      </p>
    </div>
  );
}
