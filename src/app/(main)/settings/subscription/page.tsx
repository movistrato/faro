import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Crown,
  CreditCard,
  CalendarDays,
  AlertTriangle,
  CheckCircle2,
  Infinity,
  Zap,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getSubscriptionDetails } from "@/lib/subscription";
import { ManageSubscriptionButton } from "./manage-button";

export const dynamic = "force-dynamic";

export default function SubscriptionPage() {
  return (
    <div className="max-w-2xl mx-auto py-8 px-4 pb-28">
      <Suspense fallback={<SubscriptionSkeleton />}>
        <SubscriptionContent />
      </Suspense>
    </div>
  );
}

async function SubscriptionContent() {
  const t = await getTranslations("settings.subscription");
  const details = await getSubscriptionDetails();

  if (!details) redirect("/settings");

  const isActive =
    details.stripeStatus === "active" || details.stripeStatus === "trialing";
  const isCanceled = details.cancelAtPeriodEnd;
  const isPastDue = details.stripeStatus === "past_due";

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      {/* Header section with back button */}
      <div className="flex flex-col gap-4">
        <Link
          href="/settings"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 font-black text-xs tracking-wide uppercase border-2 border-stone-200 dark:border-slate-700 border-b-4 transition-all hover:-translate-y-0.5 active:translate-y-0 active:border-b-2 w-fit shadow-xs"
        >
          <ArrowLeft className="h-4 w-4 stroke-[2.5]" />
          {t("back")}
        </Link>

        <h1 className="text-3xl md:text-4xl font-black text-stone-800 dark:text-slate-100 tracking-tight">
          {t("title")}
        </h1>
      </div>

      {/* Admin PRO banner */}
      {details.plan === "admin" && (
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-600 via-indigo-600 to-purple-700 text-white border-2 border-purple-400/40 border-b-8 shadow-xl shadow-indigo-500/20 p-6 md:p-8">
          {/* Subtle background glow elements */}
          <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -left-12 -bottom-12 h-40 w-40 rounded-full bg-purple-400/20 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-5">
            <div className="shrink-0 w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border-2 border-white/30 shadow-inner">
              <ShieldCheck className="h-8 w-8 text-amber-300 drop-shadow-sm" />
            </div>

            <div className="flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="text-2xl font-black text-white tracking-tight">
                  {t("admin_title")}
                </h2>
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px] tracking-widest uppercase shadow-sm">
                  VIP
                </span>
              </div>
              <p className="text-sm font-bold text-purple-100/90 leading-relaxed max-w-md">
                {t("admin_description")}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Current plan card */}
      <div
        className={`relative overflow-hidden rounded-[2rem] bg-white dark:bg-slate-900 border-2 border-b-8 p-6 md:p-8 transition-all shadow-sm ${
          details.plan === "pro" || details.plan === "admin"
            ? "border-amber-400 dark:border-amber-500/60 shadow-amber-500/5"
            : "border-stone-200 dark:border-slate-800"
        }`}
      >
        {/* Decorative subtle background for PRO */}
        {(details.plan === "pro" || details.plan === "admin") && (
          <div className="absolute top-0 right-0 h-48 w-48 bg-gradient-to-bl from-amber-400/10 via-amber-200/5 to-transparent rounded-bl-full pointer-events-none -z-0" />
        )}

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`shrink-0 p-3.5 rounded-2xl border-2 shadow-sm ${
                details.plan === "pro" || details.plan === "admin"
                  ? "bg-gradient-to-br from-amber-400 to-yellow-500 border-amber-300 text-slate-950 shadow-amber-400/20"
                  : "bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-slate-700 text-stone-400"
              }`}
            >
              <Crown
                className={`h-7 w-7 ${
                  details.plan === "pro" || details.plan === "admin"
                    ? "fill-slate-950 text-slate-950"
                    : ""
                }`}
              />
            </div>

            <div>
              <h2 className="text-2xl font-black text-stone-800 dark:text-slate-100 tracking-tight">
                {details.plan === "pro" || details.plan === "admin"
                  ? t("pro_plan")
                  : t("free_plan")}
              </h2>
              <p className="text-sm font-bold text-stone-500 dark:text-slate-400 mt-0.5">
                {details.plan === "pro" || details.plan === "admin"
                  ? t("pro_description")
                  : t("free_description")}
              </p>
            </div>
          </div>

          <div className="self-start sm:self-center shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border-2 text-xs font-black uppercase tracking-wider ${
                details.plan === "admin"
                  ? "bg-purple-500/10 border-purple-400/30 text-purple-600 dark:text-purple-400"
                  : details.plan === "pro"
                    ? "bg-emerald-500/10 border-emerald-400/30 text-emerald-600 dark:text-emerald-400"
                    : "bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-slate-700 text-stone-400"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  details.plan === "admin"
                    ? "bg-purple-500 animate-pulse"
                    : details.plan === "pro"
                      ? "bg-emerald-500 animate-pulse"
                      : "bg-stone-400"
                }`}
              />
              {details.plan === "admin"
                ? t("status_admin")
                : details.plan === "pro"
                  ? t("status_active")
                  : t("status_inactive")}
            </span>
          </div>
        </div>

        {/* Benefits list for free users */}
        {details.plan === "free" && (
          <div className="mt-6 pt-6 border-t-2 border-stone-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                icon: Infinity,
                color:
                  "text-rose-500 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/50",
                label: t("benefit_hearts"),
              },
              {
                icon: Zap,
                color:
                  "text-amber-500 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/50",
                label: t("benefit_adfree"),
              },
              {
                icon: Sparkles,
                color:
                  "text-sky-500 bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-900/50",
                label: t("benefit_ai"),
              },
            ].map((b) => (
              <div
                key={b.label}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-3 border-2 ${b.color}`}
              >
                <b.icon className="h-4 w-4 shrink-0" />
                <span className="text-xs font-black text-stone-700 dark:text-slate-200">
                  {b.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* PRO benefits badge for pro users */}
        {details.plan === "pro" && !isCanceled && (
          <div className="mt-5 pt-4 border-t-2 border-stone-100 dark:border-slate-800/60 flex items-center gap-2 text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 stroke-[2.5]" />
            {t("all_benefits_active")}
          </div>
        )}
      </div>

      {/* Subscription details for paying PRO users */}
      {details.plan === "pro" && (
        <div className="bg-white dark:bg-slate-900 border-2 border-stone-200 dark:border-slate-800 border-b-8 rounded-[2rem] p-6 md:p-8 shadow-sm">
          <h3 className="text-lg font-black text-stone-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            {t("details_title")}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Status */}
            <div className="flex items-center justify-between p-4 bg-stone-50 dark:bg-slate-950 rounded-2xl border-2 border-stone-100 dark:border-slate-800">
              <span className="text-xs font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                {t("status")}
              </span>
              <div className="flex items-center gap-2">
                {isPastDue ? (
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                ) : isActive ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : null}
                <span
                  className={`text-sm font-black ${
                    isActive
                      ? "text-emerald-600 dark:text-emerald-400"
                      : isPastDue
                        ? "text-red-500"
                        : "text-stone-500"
                  }`}
                >
                  {isPastDue
                    ? t("status_past_due")
                    : isCanceled
                      ? t("status_canceling")
                      : isActive
                        ? t("status_active")
                        : (details.stripeStatus ?? t("status_unknown"))}
                </span>
              </div>
            </div>

            {/* Next billing date */}
            {details.currentPeriodEnd && (
              <div className="flex items-center justify-between p-4 bg-stone-50 dark:bg-slate-950 rounded-2xl border-2 border-stone-100 dark:border-slate-800">
                <span className="text-xs font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                  {isCanceled ? t("access_until") : t("next_billing")}
                </span>
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-stone-400" />
                  <span className="text-sm font-black text-stone-700 dark:text-slate-200">
                    {new Intl.DateTimeFormat("pt-PT", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }).format(details.currentPeriodEnd)}
                  </span>
                </div>
              </div>
            )}

            {/* Card info */}
            {details.cardLast4 && (
              <div className="sm:col-span-2 flex items-center justify-between p-4 bg-stone-50 dark:bg-slate-950 rounded-2xl border-2 border-stone-100 dark:border-slate-800">
                <span className="text-xs font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                  {t("payment_method")}
                </span>
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-stone-400" />
                  <span className="text-sm font-black text-stone-700 dark:text-slate-200 uppercase tracking-wide">
                    {details.cardBrand} •••• {details.cardLast4}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action area */}
      <div className="bg-white dark:bg-slate-900 border-2 border-stone-200 dark:border-slate-800 border-b-8 rounded-[2rem] p-6 md:p-8 shadow-sm">
        {details.plan === "free" ? (
          <div className="text-center space-y-4">
            <h3 className="text-xl font-black text-stone-800 dark:text-slate-100">
              {t("upgrade_title")}
            </h3>
            <p className="text-sm font-bold text-stone-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              {t("upgrade_description")}
            </p>
            <div className="pt-2">
              <ManageSubscriptionButton isPro={false} />
            </div>
          </div>
        ) : details.plan === "admin" ? (
          <div className="flex items-center justify-center gap-2.5 p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border-2 border-purple-200 dark:border-purple-800/60 text-purple-700 dark:text-purple-300">
            <ShieldCheck className="h-5 w-5 text-purple-600 dark:text-purple-400 shrink-0" />
            <p className="text-sm font-black">{t("admin_no_action")}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <h3 className="text-lg font-black text-stone-800 dark:text-slate-100 text-center">
              {t("manage_title")}
            </h3>
            <p className="text-sm font-bold text-stone-500 dark:text-slate-400 text-center max-w-md mx-auto leading-relaxed">
              {isCanceled
                ? t("manage_description_canceled")
                : t("manage_description")}
            </p>
            <div className="pt-2">
              <ManageSubscriptionButton isPro={true} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SubscriptionSkeleton() {
  return (
    <div className="max-w-2xl mx-auto py-8 px-4 pb-24">
      <div className="flex flex-col gap-6 animate-pulse">
        <div className="h-8 w-32 bg-stone-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-10 w-64 bg-stone-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-[180px] bg-white dark:bg-slate-900 border-2 border-stone-200 dark:border-slate-800 border-b-8 rounded-[2rem]" />
        <div className="h-[220px] bg-white dark:bg-slate-900 border-2 border-stone-200 dark:border-slate-800 border-b-8 rounded-[2rem]" />
      </div>
    </div>
  );
}
