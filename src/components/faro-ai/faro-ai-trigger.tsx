"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, MessageSquare, X } from "lucide-react";
import { useUISounds } from "@/hooks/use-ui-sounds";

interface FaroAITriggerProps {
  isOpen: boolean;
  onClick: () => void;
  currentPath: string;
}

export const FaroAITrigger = ({
  isOpen,
  onClick,
  currentPath,
}: FaroAITriggerProps) => {
  const { playClick } = useUISounds();
  const [showCallout, setShowCallout] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Reset dismissed state when route changes
    setIsDismissed(false);
    setShowCallout(false);
  }, [currentPath]);

  useEffect(() => {
    if (isOpen || isDismissed) {
      setShowCallout(false);
      return;
    }

    // Show a silent gentle hint after 5 seconds (zero sound notification)
    const showTimer = setTimeout(() => {
      setShowCallout(true);
    }, 5000);

    // Automatically hide callout after 7 seconds if user does not interact
    const hideTimer = setTimeout(() => {
      setShowCallout(false);
    }, 12000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [isOpen, isDismissed, currentPath]);

  const getCalloutText = () => {
    if (currentPath.includes("/practice"))
      return "Precisas de ajuda nesta regra?";
    if (currentPath.includes("/quests"))
      return "Queres dicas para o baú diário?";
    return "Olá! Tens dúvidas? Estou aqui!";
  };

  const handleTriggerClick = () => {
    playClick();
    setShowCallout(false);
    onClick();
  };

  const handleDismissCallout = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowCallout(false);
    setIsDismissed(true);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 select-none pointer-events-auto">
      <AnimatePresence>
        {showCallout && !isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            onClick={handleTriggerClick}
            className="cursor-pointer max-w-[240px] bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 pl-3.5 pr-2 py-2.5 rounded-2xl rounded-br-sm shadow-xl border-2 border-emerald-400/80 dark:border-emerald-600/80 text-xs font-black tracking-wide flex items-center justify-between gap-2.5 group hover:border-emerald-500 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles
                className="w-3.5 h-3.5 text-emerald-500 shrink-0 animate-spin"
                style={{ animationDuration: "6s" }}
              />
              <span className="truncate">{getCalloutText()}</span>
            </div>

            {/* Close button for non-intrusive control */}
            <button
              type="button"
              onClick={handleDismissCallout}
              aria-label="Fechar mensagem"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={handleTriggerClick}
        whileHover={{ scale: 1.08, y: -2 }}
        whileTap={{ scale: 0.92, y: 1 }}
        aria-label="Abrir Faro AI"
        className="relative group p-1 rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400"
      >
        {/* Living aura glow */}
        <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-400 opacity-70 blur-md group-hover:opacity-100 transition duration-500 group-hover:duration-200 animate-pulse" />

        {/* Mascot Avatar Button */}
        <div className="relative w-16 h-16 rounded-full bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 border-[3px] border-white dark:border-slate-700 shadow-2xl flex items-center justify-center overflow-hidden">
          <div className="relative w-12 h-12">
            <Image
              src="/mascot.svg"
              alt="Faro AI Mascot"
              fill
              className="object-contain drop-shadow-md"
              onError={(e) => {
                e.currentTarget.src = "/faro_icon.png";
              }}
            />
          </div>

          {/* Message indicator badge */}
          <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 flex items-center justify-center">
            <MessageSquare className="w-2.5 h-2.5 text-white" />
          </div>
        </div>
      </motion.button>
    </div>
  );
};
