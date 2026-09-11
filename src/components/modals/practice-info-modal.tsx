"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Mic, PenTool, Sparkles, Zap, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PracticeInfoModal = ({ isOpen, onOpenChange }: Props) => {
  const t = useTranslations("modals");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 border-0 bg-transparent shadow-none [&>button]:hidden z-[100]">
        <div className="relative bg-[#fbf9f6] dark:bg-slate-950 border-2 border-stone-200 dark:border-slate-800 border-b-[8px] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col items-center">
          {/* Custom Tactile Close Button */}
          <DialogClose className="absolute right-4 top-4 h-9 w-9 flex items-center justify-center rounded-xl bg-white/20 text-white hover:bg-white/30 active:translate-y-0.5 border-b-2 border-black/20 transition-all z-50">
            <X className="w-5 h-5 font-black" />
          </DialogClose>

          {/* Luminous Duolingo Max Header */}
          <DialogHeader className="w-full bg-gradient-to-br from-[#58cc02] via-[#22c55e] to-[#0ea5e9] p-8 pt-9 pb-11 flex flex-col items-center justify-center relative overflow-hidden text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-white/40 shadow-inner flex items-center justify-center mb-3 relative z-10">
              <Zap className="w-9 h-9 text-white fill-white drop-shadow-sm animate-pulse" />
            </div>

            <div className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-white/20 border border-white/30 text-[10px] font-black uppercase tracking-widest text-white mb-2 shadow-sm">
              <Sparkles className="w-3 h-3" /> Faro Max AI
            </div>

            <DialogTitle className="text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-md relative z-10 uppercase">
              {t("practice_area")}
            </DialogTitle>
          </DialogHeader>

          {/* Content Area */}
          <div className="flex flex-col items-center justify-center gap-5 p-6 sm:p-8 w-full -mt-6 bg-[#fbf9f6] dark:bg-slate-950 rounded-t-[2.5rem] relative z-20">
            <p className="text-xs sm:text-sm font-bold text-stone-500 dark:text-slate-400 text-center leading-relaxed">
              {t.rich("practice_modal_desc", {
                highlight: (chunks: React.ReactNode) => (
                  <span className="text-emerald-600 dark:text-emerald-400 font-black">
                    {chunks}
                  </span>
                ),
              })}
            </p>

            <div className="flex flex-col gap-2.5 w-full">
              {/* Escrita & Leitura */}
              <div className="flex items-center gap-3.5 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border-2 border-stone-200 dark:border-slate-800 border-b-4 shadow-sm">
                <div className="h-11 w-11 rounded-xl bg-sky-500 border-b-2 border-sky-700 flex items-center justify-center shrink-0 shadow-sm">
                  <PenTool className="w-5 h-5 text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="font-black text-stone-800 dark:text-slate-100 uppercase tracking-wide text-xs">
                    {t("writing_reading_title")}
                  </span>
                  <span className="text-[11px] font-bold text-stone-500 dark:text-slate-400">
                    {t("writing_reading_desc")}
                  </span>
                </div>
              </div>

              {/* Escuta & Fala */}
              <div className="flex items-center gap-3.5 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border-2 border-stone-200 dark:border-slate-800 border-b-4 shadow-sm">
                <div className="h-11 w-11 rounded-xl bg-rose-500 border-b-2 border-rose-700 flex items-center justify-center shrink-0 shadow-sm">
                  <Mic className="w-5 h-5 text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="font-black text-stone-800 dark:text-slate-100 uppercase tracking-wide text-xs">
                    {t("listening_speaking_title")}
                  </span>
                  <span className="text-[11px] font-bold text-stone-500 dark:text-slate-400">
                    {t("listening_speaking_desc")}
                  </span>
                </div>
              </div>

              {/* Conversação Fluída */}
              <div className="flex items-center gap-3.5 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border-2 border-stone-200 dark:border-slate-800 border-b-4 shadow-sm">
                <div className="h-11 w-11 rounded-xl bg-emerald-500 border-b-2 border-emerald-700 flex items-center justify-center shrink-0 shadow-sm">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="font-black text-stone-800 dark:text-slate-100 uppercase tracking-wide text-xs">
                    {t("fluent_conv_title")}
                  </span>
                  <span className="text-[11px] font-bold text-stone-500 dark:text-slate-400">
                    {t("fluent_conv_desc")}
                  </span>
                </div>
              </div>
            </div>

            <div className="w-full mt-1">
              <Button
                onClick={() => onOpenChange(false)}
                className="w-full h-12 bg-[#58cc02] hover:bg-[#46a302] text-white font-black text-sm uppercase tracking-wider rounded-2xl border-b-4 border-[#3c8c01] active:border-b-0 active:translate-y-1 transition-all shadow-md"
              >
                {t("lets_practice")}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
