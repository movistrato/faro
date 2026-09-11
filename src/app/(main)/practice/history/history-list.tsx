"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import {
  MessageSquare,
  Mic,
  Calendar,
  BookOpen,
  Headphones,
  Sparkles,
  Bot,
  ChevronRight,
  CheckCircle2,
  TrendingUp,
  Award,
} from "lucide-react";

interface CorrectionItem {
  original: string;
  correction: string;
  explication?: string;
}

interface FeedbackData {
  feedback?: string;
  corrections?: CorrectionItem[];
  pronunciationTips?: string;
  strengths?: string[];
  suggestions?: string[];
}

export type PracticeSession = {
  id: number;
  type: "writing" | "speaking" | "reading" | "listening";
  prompt: string;
  userInput: string | null;
  feedback: unknown;
  score: number | null;
  createdAt: Date | null;
};

type FilterType = "all" | "writing" | "speaking" | "reading" | "listening";

const parseFeedbackData = (raw: unknown): FeedbackData => {
  if (!raw) return {};
  if (typeof raw === "object") return raw as FeedbackData;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as FeedbackData;
    } catch {
      return { feedback: raw };
    }
  }
  return {};
};

export const HistoryList = ({ history }: { history: PracticeSession[] }) => {
  const t = useTranslations("practice");
  const [filter, setFilter] = useState<FilterType>("all");

  const filteredHistory = history.filter((session) => {
    if (filter === "all") return true;
    return session.type === filter;
  });

  // Group sessions by localized date
  const groupedHistory: Record<string, PracticeSession[]> = {};

  filteredHistory.forEach((session) => {
    const dateStr = session.createdAt
      ? new Date(session.createdAt).toLocaleDateString("pt-PT", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      : "Data Recente";

    if (!groupedHistory[dateStr]) {
      groupedHistory[dateStr] = [];
    }
    groupedHistory[dateStr].push(session);
  });

  const getFilterCount = (type: FilterType) => {
    if (type === "all") return history.length;
    return history.filter((s) => s.type === type).length;
  };

  const filterOptions: Array<{
    id: FilterType;
    label: string;
    icon: typeof MessageSquare | null;
    activeClass: string;
    badgeClass: string;
  }> = [
    {
      id: "all",
      label: "Todos",
      icon: null,
      activeClass:
        "bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-950 dark:border-white shadow-slate-900/20",
      badgeClass: "bg-white/20 dark:bg-slate-900/20 text-current",
    },
    {
      id: "writing",
      label: "Escrita",
      icon: MessageSquare,
      activeClass: "bg-sky-500 text-white border-sky-600 shadow-sky-500/25",
      badgeClass: "bg-white/25 text-white",
    },
    {
      id: "speaking",
      label: "Fala",
      icon: Mic,
      activeClass: "bg-rose-500 text-white border-rose-600 shadow-rose-500/25",
      badgeClass: "bg-white/25 text-white",
    },
    {
      id: "reading",
      label: "Leitura",
      icon: BookOpen,
      activeClass:
        "bg-emerald-500 text-white border-emerald-600 shadow-emerald-500/25",
      badgeClass: "bg-white/25 text-white",
    },
    {
      id: "listening",
      label: "Audição",
      icon: Headphones,
      activeClass:
        "bg-purple-500 text-white border-purple-600 shadow-purple-500/25",
      badgeClass: "bg-white/25 text-white",
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* ── Filter Pills Bar ── */}
      <div className="flex flex-wrap items-center gap-2.5 py-2 overflow-x-auto no-scrollbar">
        {filterOptions.map((opt) => {
          const Icon = opt.icon;
          const isActive = filter === opt.id;
          const count = getFilterCount(opt.id);

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-black uppercase tracking-wider text-xs transition-all duration-150 border-2 border-b-4 active:border-b-2 active:translate-y-0.5",
                isActive
                  ? opt.activeClass
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60",
              )}
            >
              {Icon && <Icon className="w-4 h-4 shrink-0" strokeWidth={2.5} />}
              <span>{opt.label}</span>
              <span
                className={cn(
                  "ml-0.5 px-2 py-0.5 rounded-full text-[10px] font-black",
                  isActive
                    ? opt.badgeClass
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Sessions Grouped by Date ── */}
      {Object.keys(groupedHistory).length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-white dark:bg-slate-900/60 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-8">
          <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-4 text-slate-400">
            <Sparkles className="w-8 h-8" />
          </div>
          <h3 className="text-base font-black uppercase text-slate-700 dark:text-slate-200 tracking-tight">
            Nenhuma sessão encontrada
          </h3>
          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-1 max-w-xs">
            Ainda não realizaste práticas com este filtro específico.
          </p>
        </div>
      ) : (
        Object.entries(groupedHistory).map(([date, sessions]) => (
          <div key={date} className="space-y-4">
            <div className="flex items-center gap-3 ml-1">
              <div className="w-8 h-8 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center border-b-2 border-slate-300 dark:border-slate-700 shrink-0">
                <Calendar
                  className="h-4 w-4 text-slate-500 dark:text-slate-400"
                  strokeWidth={2.5}
                />
              </div>
              <h2 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider">
                {date}
              </h2>
              <div className="h-0.5 flex-1 bg-slate-200 dark:bg-slate-800 rounded-full ml-2 hidden sm:block" />
            </div>

            <div className="grid gap-5">
              {sessions.map((session) => (
                <HistoryCard key={session.id} session={session} />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

const HistoryCard = ({ session }: { session: PracticeSession }) => {
  const feedbackData = parseFeedbackData(session.feedback);

  const getThemeConfig = () => {
    switch (session.type) {
      case "writing":
        return {
          label: "Prática de Escrita",
          icon: MessageSquare,
          badgeBg: "bg-sky-500",
          borderB: "border-sky-600",
          badgeLight:
            "bg-sky-100 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 border-sky-200 dark:border-sky-800",
        };
      case "speaking":
        return {
          label: "Prática de Fala",
          icon: Mic,
          badgeBg: "bg-rose-500",
          borderB: "border-rose-600",
          badgeLight:
            "bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-800",
        };
      case "reading":
        return {
          label: "Prática de Leitura",
          icon: BookOpen,
          badgeBg: "bg-emerald-500",
          borderB: "border-emerald-600",
          badgeLight:
            "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
        };
      case "listening":
        return {
          label: "Prática de Audição",
          icon: Headphones,
          badgeBg: "bg-purple-500",
          borderB: "border-purple-600",
          badgeLight:
            "bg-purple-100 dark:bg-purple-950/50 text-purple-600 dark:text-purple-300 border-purple-200 dark:border-purple-800",
        };
    }
  };

  const theme = getThemeConfig();
  const Icon = theme.icon;

  const getScoreBadge = (score: number | null) => {
    if (score === null) return null;

    const isHigh = score >= 80;
    const isMedium = score >= 60;

    return (
      <div
        className={cn(
          "flex items-center gap-2 px-3.5 py-1.5 rounded-2xl border-2 border-b-4 shrink-0 shadow-sm transition-transform group-hover:scale-105",
          isHigh
            ? "bg-emerald-500 border-emerald-600 text-white"
            : isMedium
              ? "bg-amber-500 border-amber-600 text-white"
              : "bg-rose-500 border-rose-600 text-white",
        )}
      >
        <Award className="w-4 h-4 shrink-0" />
        <div className="flex flex-col leading-none">
          <span className="text-[9px] uppercase font-black opacity-90 tracking-wider">
            Precisão
          </span>
          <span className="text-base font-black tracking-tight mt-0.5">
            {score}%
          </span>
        </div>
      </div>
    );
  };

  return (
    <article className="group relative rounded-3xl border-2 border-b-[6px] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900 p-5 sm:p-7 transition-all duration-200 shadow-sm hover:shadow-md">
      {/* ── Top Header ── */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3.5">
          <div
            className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center text-white border-2 border-b-4 shrink-0 shadow-sm",
              theme.badgeBg,
              theme.borderB,
            )}
          >
            <Icon className="w-6 h-6" strokeWidth={2.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border",
                  theme.badgeLight,
                )}
              >
                {theme.label}
              </span>
            </div>
            <h3 className="font-bold text-sm sm:text-base text-slate-800 dark:text-slate-100 mt-1 line-clamp-2">
              {session.prompt}
            </h3>
          </div>
        </div>

        {getScoreBadge(session.score)}
      </div>

      {/* ── Content Exchange (User Input + AI Feedback) ── */}
      <div className="space-y-4 pt-1 border-t border-slate-100 dark:border-slate-800/80">
        {/* User Response */}
        {session.userInput && (
          <div className="flex items-start gap-3 mt-3">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 mt-0.5 text-slate-500 dark:text-slate-400 font-black text-[11px] uppercase">
              Tu
            </div>
            <div className="flex-1 bg-slate-50 dark:bg-slate-800/60 rounded-2xl rounded-tl-sm p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-700/80">
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
                {session.userInput}
              </p>
            </div>
          </div>
        )}

        {/* AI Feedback Bubble */}
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 mt-0.5 text-white shadow-sm border-2 border-indigo-400">
            <Bot className="w-4 h-4" />
          </div>

          <div className="flex-1 bg-gradient-to-br from-indigo-50/70 via-purple-50/40 to-sky-50/30 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-slate-900 rounded-2xl rounded-tl-sm p-4 sm:p-5 border-2 border-indigo-100 dark:border-indigo-900/50">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3" /> Faro Max AI
              </span>
            </div>

            {feedbackData.feedback ? (
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
                {feedbackData.feedback}
              </p>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                Sessão concluída com sucesso.
              </p>
            )}

            {/* Writing Corrections */}
            {session.type === "writing" &&
              feedbackData.corrections &&
              feedbackData.corrections.length > 0 && (
                <div className="mt-4 pt-3 border-t border-indigo-100 dark:border-indigo-900/40 space-y-2.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700 dark:text-indigo-300 block">
                    Correções Sugeridas
                  </span>
                  <div className="grid gap-2">
                    {feedbackData.corrections.map((corr, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-950 shadow-2xs"
                      >
                        <div className="flex items-center gap-2 flex-1 text-xs text-rose-600 dark:text-rose-400 font-medium line-through">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                          {corr.original}
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 hidden sm:block shrink-0" />
                        <div className="flex items-center gap-2 flex-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1.5 rounded-lg">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          {corr.correction}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Speaking Pronunciation Tip */}
            {session.type === "speaking" && feedbackData.pronunciationTips && (
              <div className="mt-4 pt-3 border-t border-indigo-100 dark:border-indigo-900/40 flex items-start gap-3 bg-white/80 dark:bg-slate-900/80 p-3.5 rounded-xl border border-indigo-100 dark:border-indigo-950">
                <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Mic className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300 block mb-0.5">
                    Dica de Pronúncia
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                    {feedbackData.pronunciationTips}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
