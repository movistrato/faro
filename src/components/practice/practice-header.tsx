"use client";

import { useTranslations } from "next-intl";
import { useState, useEffect } from "react";
import { HelpCircle, History, Sparkles, Zap } from "lucide-react";
import Link from "next/link";
import { PracticeInfoModal } from "@/components/modals/practice-info-modal";
import { usePreferencesStore } from "@/store/use-preferences-store";

export const PracticeHeader = () => {
  const t = useTranslations("practice");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const hasSeenModal = usePreferencesStore(
    (state) => state.hasSeenPracticeModal,
  );
  const setPreference = usePreferencesStore((state) => state.setPreference);

  useEffect(() => {
    setIsMounted(true);
    if (!hasSeenModal) {
      setIsModalOpen(true);
      setPreference("hasSeenPracticeModal", true);
    }
  }, [hasSeenModal, setPreference]);

  return (
    <div className="relative mb-6">
      {isMounted && (
        <PracticeInfoModal isOpen={isModalOpen} onOpenChange={setIsModalOpen} />
      )}

      {/* Hero Header: Clean, balanced Duolingo Max card (white in light, sleek slate in dark) */}
      <div className="relative bg-white dark:bg-slate-900 rounded-3xl sm:rounded-[2.5rem] p-6 sm:p-8 border-2 border-b-[6px] border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Subtle Ambient Light Accents (Non-intrusive) */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-bl from-emerald-500/10 via-teal-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-gradient-to-tr from-sky-500/10 via-indigo-500/5 to-transparent rounded-full blur-2xl pointer-events-none" />

        {/* Top Control Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2 mb-6">
          <Link
            href="/practice/history"
            className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 active:translate-y-0.5 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-3.5 py-2 rounded-2xl text-xs font-black uppercase tracking-wider transition-all"
          >
            <History className="w-4 h-4 text-emerald-500" />
            <span>{t("history_button")}</span>
          </Link>

          {/* Duolingo Max Signature Pill */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 shadow-2xs">
            <Zap className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500" />
            <span>Faro Max AI</span>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            aria-label="Abrir guia de treino"
            className="inline-flex items-center justify-center w-10 h-10 bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 active:translate-y-0.5 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-2xl transition-all"
          >
            <HelpCircle className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </button>
        </div>

        {/* Center Content */}
        <div className="relative z-10 flex flex-col items-center text-center max-w-xl mx-auto">
          {/* Subtle Glowing AI Emblem */}
          <div className="relative mb-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-md flex items-center justify-center">
              <div className="w-full h-full rounded-[14px] bg-slate-900 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-emerald-400" />
              </div>
            </div>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-slate-800 dark:text-slate-100 uppercase tracking-tight leading-tight">
            {t("title")}
          </h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold leading-relaxed max-w-md">
            {t("description")}
          </p>
        </div>
      </div>
    </div>
  );
};
