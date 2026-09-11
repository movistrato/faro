import { Suspense } from "react";
import {
  Mic,
  PenTool,
  BookOpen,
  Headphones,
  HeartPulse,
  Bot,
  Sparkles,
  Lock,
  ShieldAlert,
  Radio,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { getUserProgress } from "@/db/queries";
import { checkSubscription } from "@/lib/subscription";
import { PracticeHeader } from "@/components/practice/practice-header";
import { PracticeSkillCard } from "@/components/practice/practice-skill-card";

export const dynamic = "force-dynamic";

export default function PracticePage() {
  return (
    <div className="flex flex-col gap-6 px-4 sm:px-6 py-6 max-w-[1056px] mx-auto w-full">
      <PracticeHeader />
      <Suspense fallback={<PracticeSkeleton />}>
        <PracticeData />
      </Suspense>
    </div>
  );
}

async function PracticeData() {
  const { getTranslations } = await import("next-intl/server");
  const t = await getTranslations("practice");
  const userProgress = await getUserProgress();
  const hasFullHearts = (userProgress?.hearts ?? 5) >= 5;
  const isPro = await checkSubscription();

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      {/* ── 1. Hero Feature Bento: Live AI Conversation ── */}
      {isPro && (
        <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border-2 border-indigo-900/40 border-b-[6px] border-b-slate-950 text-white shadow-xl overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex-1 space-y-2.5 z-10 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[11px] font-black uppercase tracking-wider text-emerald-300">
              <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
              <span>{t("new")} • Imersão Total</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight drop-shadow-sm">
              {t("fluent_conversation")}
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm font-medium max-w-lg leading-relaxed">
              {t("fluent_conversation_desc")}
            </p>
          </div>

          {/* Equalizer Visualizer & Action */}
          <div className="flex flex-col sm:flex-row md:flex-col items-center gap-3.5 z-10 shrink-0">
            <div className="flex items-center gap-1.5 h-11 px-3.5 rounded-xl bg-black/40 border border-white/10 backdrop-blur-md">
              <div
                className="w-1.5 h-5 bg-emerald-400 rounded-full animate-pulse"
                style={{ animationDelay: "0ms" }}
              />
              <div
                className="w-1.5 h-8 bg-teal-300 rounded-full animate-pulse"
                style={{ animationDelay: "150ms" }}
              />
              <div
                className="w-1.5 h-6 bg-sky-400 rounded-full animate-pulse"
                style={{ animationDelay: "300ms" }}
              />
              <div
                className="w-1.5 h-4 bg-emerald-300 rounded-full animate-pulse"
                style={{ animationDelay: "450ms" }}
              />
              <span className="text-[11px] font-black text-emerald-300 pl-2">
                Voz IA
              </span>
            </div>

            <Link href="/practice/conversation" className="w-full sm:w-auto">
              <span className="inline-flex w-full items-center justify-center gap-2 bg-[#58cc02] hover:bg-[#46a302] text-white px-7 py-3 rounded-2xl font-black uppercase tracking-wider border-b-4 border-[#3c8c01] active:border-b-0 active:translate-y-1 transition-all shadow-lg hover:shadow-emerald-500/20 text-xs">
                <Zap className="w-4 h-4 fill-white" />
                {t("start_now")}
              </span>
            </Link>
          </div>
        </div>
      )}

      {/* ── 2. The 4 Mastery Pillars Grid ── */}
      {isPro ? (
        <div className="grid gap-5 md:grid-cols-2">
          <PracticeSkillCard
            href="/practice/writing"
            title={t("writing")}
            description={t("writing_desc")}
            icon={PenTool}
            color={{
              bg: "bg-[#1cb0f6]",
              border: "border-[#1899d6]",
              shadow: "shadow-sky-500/20",
              glow: "bg-sky-500/20",
              pill: "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800",
            }}
            tags={["Gramática Ativa", "Sintaxe"]}
          />

          <PracticeSkillCard
            href="/practice/speaking"
            title={t("speaking")}
            description={t("speaking_desc")}
            icon={Mic}
            color={{
              bg: "bg-[#ff4b4b]",
              border: "border-[#ea2b2b]",
              shadow: "shadow-rose-500/20",
              glow: "bg-rose-500/20",
              pill: "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800",
            }}
            tags={["Fonética", "Pronúncia"]}
          />

          <PracticeSkillCard
            href="/practice/reading"
            title={t("reading")}
            description={t("reading_desc")}
            icon={BookOpen}
            color={{
              bg: "bg-[#58cc02]",
              border: "border-[#46a302]",
              shadow: "shadow-emerald-500/20",
              glow: "bg-emerald-500/20",
              pill: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800",
            }}
            tags={["Textos Adaptativos", "Vocabulário"]}
          />

          <PracticeSkillCard
            href="/practice/listening"
            title={t("listening")}
            description={t("listening_desc")}
            icon={Headphones}
            color={{
              bg: "bg-[#ce82ff]",
              border: "border-[#a552c9]",
              shadow: "shadow-purple-500/20",
              glow: "bg-purple-500/20",
              pill: "bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800",
            }}
            tags={["Áudio Estúdio", "Ditado"]}
          />

          <div className="md:col-span-2">
            <PracticeSkillCard
              href="/practice/survival"
              title={t("survival_mode")}
              description={t("survival_mode_desc")}
              badge={t("new")}
              icon={ShieldAlert}
              color={{
                bg: "bg-slate-800 dark:bg-slate-700",
                border: "border-slate-950 dark:border-slate-900",
                shadow: "shadow-slate-500/20",
                glow: "bg-slate-500/20",
                pill: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800",
              }}
              tags={["Desafio Rápido", "Alta Pressão", "Bónus XP"]}
            />
          </div>
        </div>
      ) : (
        /* ── Pro Paywall Hero ── */
        <div className="relative rounded-[2.5rem] p-8 sm:p-12 bg-gradient-to-br from-slate-950 via-[#1e1b4b] to-[#312e81] border-2 border-indigo-500/40 border-b-[10px] border-b-indigo-950 text-white shadow-2xl flex flex-col items-center text-center overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 border-2 border-indigo-400/30 flex items-center justify-center mb-6 shadow-inner">
            <Lock className="w-8 h-8 text-indigo-300" />
          </div>
          <h3 className="text-3xl sm:text-4xl font-black uppercase tracking-tight mb-3">
            {t("ia_practice_locked")}
          </h3>
          <p className="text-indigo-200/90 font-bold max-w-md text-sm sm:text-base mb-8">
            {t("pro_upgrade_desc")}
          </p>
          <div className="grid sm:grid-cols-3 gap-3 w-full max-w-xl mb-8">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <HeartPulse className="w-5 h-5 text-rose-400 shrink-0" />
              <span className="text-xs font-black text-white">
                {t("unlimited_hearts")}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <Bot className="w-5 h-5 text-indigo-400 shrink-0" />
              <span className="text-xs font-black text-white">
                {t("unlimited_ai_practice")}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="text-xs font-black text-white">
                {t("ad_free_experience")}
              </span>
            </div>
          </div>
          <Link href="/shop">
            <span className="inline-flex bg-gradient-to-r from-fuchsia-500 to-indigo-600 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-wider border-b-4 border-indigo-900 active:border-b-0 active:translate-y-1 transition-all shadow-lg">
              {t("unlock_pro")}
            </span>
          </Link>
        </div>
      )}

      {/* ── 3. Heart Clinic Station ── */}
      <div className="mt-2">
        {hasFullHearts ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-stone-200 dark:border-slate-800 border-b-[6px] p-6 sm:p-8 flex items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-200 dark:border-rose-900 flex items-center justify-center shrink-0">
                <HeartPulse className="w-7 h-7 text-rose-500" />
              </div>
              <div>
                <h4 className="text-lg font-black text-stone-800 dark:text-slate-100">
                  {t("heart_clinic")}
                </h4>
                <p className="text-xs font-bold text-stone-500 dark:text-slate-400 mt-0.5">
                  {t("hearts_full")}
                </p>
              </div>
            </div>
            <span className="px-3.5 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 font-black text-xs border border-emerald-300 dark:border-emerald-800">
              5/5 Cheio
            </span>
          </div>
        ) : (
          <Link href="/lesson?clinic=true">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-rose-300 dark:border-rose-900 border-b-[6px] border-b-rose-500 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md hover:-translate-y-0.5 transition-transform cursor-pointer group">
              <div className="flex items-center gap-4 text-center sm:text-left">
                <div className="w-14 h-14 rounded-2xl bg-rose-500 border-b-4 border-rose-700 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                  <HeartPulse className="w-7 h-7 text-white animate-pulse" />
                </div>
                <div>
                  <h4 className="text-lg font-black text-stone-800 dark:text-slate-100">
                    {t("heart_clinic")}
                  </h4>
                  <p className="text-xs font-bold text-rose-500 mt-0.5">
                    {t("hearts_recover")}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white px-5 py-2.5 rounded-xl font-black uppercase text-xs tracking-wider border-b-4 border-rose-700 active:border-b-0 transition-all shadow-sm shrink-0">
                {t("practice_to_gain_heart")}
              </span>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}

function PracticeSkeleton() {
  return (
    <div className="flex flex-col gap-6 animate-pulse">
      <div className="h-44 bg-stone-200 dark:bg-slate-800 rounded-3xl" />
      <div className="grid gap-5 md:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-48 bg-stone-200 dark:bg-slate-800 rounded-3xl"
          />
        ))}
      </div>
      <div className="h-24 bg-stone-200 dark:bg-slate-800 rounded-3xl" />
    </div>
  );
}
