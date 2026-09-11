import { getPracticeHistory } from "@/actions/practice";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { ArrowLeft, History, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { HistoryList } from "./history-list";
import { checkSubscription } from "@/lib/subscription";
import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const t = await getTranslations("practice");
  const { userId } = await auth();

  if (!userId) redirect("/learn");

  const isPro = await checkSubscription();
  if (!isPro) redirect("/practice");

  const history = await getPracticeHistory();

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="p-4 sm:p-6 w-full max-w-5xl mx-auto">
        {/* Luminous Header */}
        <div className="relative bg-gradient-to-br from-[#0284c7] via-[#2563eb] to-[#7c3aed] dark:from-slate-950 dark:via-indigo-950/50 dark:to-slate-950 rounded-3xl sm:rounded-[2.5rem] p-6 sm:p-10 shadow-xl overflow-hidden border-2 border-sky-300 dark:border-indigo-800 border-b-[8px] border-b-[#1d4ed8] dark:border-b-indigo-950 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <Link
            href="/practice"
            className="absolute top-5 left-5 flex items-center justify-center h-10 w-10 bg-white/20 hover:bg-white/30 text-white rounded-xl transition-all active:translate-y-0.5 z-20 border-b-2 border-black/20 backdrop-blur-sm shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="flex items-center gap-4 relative z-10 mt-10 md:mt-0 md:ml-14">
            <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl border-2 border-white/30 flex items-center justify-center shrink-0 shadow-inner">
              <History className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-sky-100 text-[10px] font-black uppercase tracking-wider mb-1">
                <Sparkles className="w-3 h-3 text-sky-200" /> Faro Max AI
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-white uppercase tracking-tight drop-shadow-sm">
                {t("title")}
              </h1>
              <p className="text-sky-100/90 text-xs sm:text-sm font-bold mt-0.5">
                {t("subtitle")}
              </p>
            </div>
          </div>

          <div className="relative z-10 flex justify-center md:justify-end shrink-0">
            <div className="flex flex-col items-center bg-white/15 backdrop-blur-md px-5 py-3 rounded-2xl border-2 border-white/20 shadow-md">
              <span className="text-sky-100 text-[10px] font-black uppercase tracking-widest">
                {t("sessions_label")}
              </span>
              <span className="text-white font-black text-3xl sm:text-4xl leading-none mt-1">
                {history.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="relative w-24 h-24 mb-4">
              <Image
                src="/mascot.svg"
                alt="Faro"
                fill
                className="object-contain"
                onError={(e) => {
                  e.currentTarget.src = "/faro_icon.png";
                }}
              />
            </div>
            <h2 className="text-xl font-black text-stone-800 dark:text-slate-100 tracking-tight uppercase mb-2">
              {t("no_history_title")}
            </h2>
            <p className="text-xs font-bold text-stone-500 dark:text-slate-400 max-w-xs mx-auto mb-6">
              {t("no_history_description")}
            </p>
            <Link href="/practice">
              <span className="inline-flex bg-[#58cc02] hover:bg-[#46a302] text-white px-7 py-3.5 rounded-2xl font-black uppercase text-xs tracking-wider border-b-4 border-[#3c8c01] active:border-b-0 active:translate-y-1 transition-all shadow-md">
                {t("start_practicing")}
              </span>
            </Link>
          </div>
        ) : (
          <HistoryList history={history} />
        )}
      </div>
    </div>
  );
}
