"use client";

import React, { useTransition } from "react";
import { useTranslations } from "next-intl";
import { createStripeUrl } from "@/actions/user-subscription";
import { Loader2, Crown, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { isNativeAndroidPlatform } from "@/lib/platform";

interface Props {
  isPro: boolean;
}

export function ManageSubscriptionButton({ isPro }: Props) {
  const t = useTranslations("settings.subscription");
  const [isPending, startTransition] = useTransition();
  const isAndroidNative = isNativeAndroidPlatform();

  const handleClick = () => {
    startTransition(async () => {
      try {
        const response = await createStripeUrl();
        if ("data" in response && response.data) {
          window.location.href = response.data;
        } else if ("message" in response) {
          toast.error(response.message);
        }
      } catch {
        toast.error(t("error"));
      }
    });
  };

  if (isAndroidNative) {
    return (
      <p
        role="status"
        className="text-center text-sm font-medium text-stone-600 dark:text-slate-300"
      >
        {t("android_subscription_unavailable")}
      </p>
    );
  }

  if (isPro) {
    return (
      <Button
        onClick={handleClick}
        disabled={isPending}
        variant="secondary"
        size="lg"
        className="w-full h-12 rounded-2xl border-2 border-stone-200 dark:border-slate-700 border-b-4 font-black tracking-wide text-xs sm:text-sm uppercase flex items-center justify-center gap-2.5 transition-all hover:-translate-y-0.5 active:translate-y-0 active:border-b-2 shadow-xs"
      >
        {isPending ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <ExternalLink className="h-4 w-4 stroke-[2.5]" />
        )}
        {isPending ? t("loading") : t("manage_button")}
      </Button>
    );
  }

  return (
    <Button
      onClick={handleClick}
      disabled={isPending}
      variant="super"
      size="lg"
      className="w-full h-13 rounded-2xl border-b-4 font-black tracking-wide text-sm uppercase flex items-center justify-center gap-2.5 shadow-lg shadow-sky-500/20 transition-all hover:-translate-y-0.5 active:translate-y-0 active:border-b-2"
    >
      {isPending ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <Crown className="h-5 w-5 fill-amber-300 text-amber-300 stroke-[2.5]" />
      )}
      {isPending ? t("loading") : t("upgrade_button")}
    </Button>
  );
}
