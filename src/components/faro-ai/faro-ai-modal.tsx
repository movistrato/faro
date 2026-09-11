"use client";

import { useRef, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, BookOpen, MessageCircle } from "lucide-react";
import { FaroAIMessageItem, type ChatMessage } from "./faro-ai-message-item";
import { FaroAICommandDock } from "./faro-ai-command-dock";

interface FaroAIModalProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onSend: (text: string) => void;
  isLoading: boolean;
  mode: "general" | "grammar" | "conversation";
  setMode: (m: "general" | "grammar" | "conversation") => void;
}

export const FaroAIModal = ({
  isOpen,
  onClose,
  messages,
  onSend,
  isLoading,
  mode,
  setMode,
}: FaroAIModalProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current)
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 25, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="fixed bottom-24 right-3 sm:right-6 w-[calc(100vw-24px)] sm:w-[410px] max-h-[calc(100dvh-115px)] h-[560px] z-50 flex flex-col bg-[#fbf9f6] dark:bg-slate-950 rounded-3xl border-2 border-stone-200 dark:border-slate-800 border-b-[6px] shadow-[0_20px_50px_rgba(0,0,0,0.25)] overflow-hidden"
      >
        {/* Tactile Duolingo + Discord Header */}
        <div className="px-4 py-3 bg-[#58cc02] border-b-4 border-[#46a302] flex items-center justify-between shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-2xl bg-white/20 border-2 border-white/30 p-1 flex items-center justify-center shadow-inner">
              <Image
                src="/mascot.svg"
                alt="Faro"
                fill
                className="object-contain p-0.5"
                onError={(e) => {
                  e.currentTarget.src = "/faro_icon.png";
                }}
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-300 border-2 border-[#46a302] rounded-full" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-white font-black text-base tracking-wide drop-shadow-sm">
                  FARO AI
                </span>
                <span className="bg-[#5865F2] text-white text-[10px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider shadow-sm">
                  @BOT
                </span>
              </div>
              <p className="text-emerald-100 text-xs font-bold leading-tight">
                O teu tutor de idiomas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar chat"
            className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 active:translate-y-0.5 border-b-2 border-black/20 text-white flex items-center justify-center transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Discord-Style Tactile Mode Switcher */}
        <div className="p-2 pb-0 shrink-0">
          <div className="grid grid-cols-3 gap-1 bg-stone-200/70 dark:bg-slate-900 p-1 rounded-2xl border border-stone-300/60 dark:border-slate-800">
            {[
              { key: "general", label: "Geral", icon: Sparkles },
              { key: "grammar", label: "Gramática", icon: BookOpen },
              { key: "conversation", label: "Conversa", icon: MessageCircle },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMode(tab.key as any)}
                  className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-black transition-all ${
                    active
                      ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm border-b-2 border-stone-300 dark:border-slate-700"
                      : "text-stone-500 dark:text-slate-400 hover:text-stone-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Message Feed */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center my-auto py-6 px-3 space-y-3">
              <div className="relative w-20 h-20">
                <Image
                  src="/mascot.svg"
                  alt="Faro"
                  fill
                  className="object-contain animate-bounce"
                  style={{ animationDuration: "2.5s" }}
                  onError={(e) => {
                    e.currentTarget.src = "/faro_icon.png";
                  }}
                />
              </div>
              <h3 className="font-black text-lg text-stone-800 dark:text-slate-100">
                Olá! Eu sou o Faro AI 🦉
              </h3>
              <p className="text-xs text-stone-500 dark:text-slate-400 max-w-xs leading-relaxed font-bold">
                Escreve{" "}
                <span className="bg-[#5865F2]/15 text-[#5865F2] font-black px-1.5 py-0.5 rounded">
                  @Faro
                </span>{" "}
                ou usa{" "}
                <span className="bg-emerald-500/15 text-emerald-600 font-black px-1.5 py-0.5 rounded">
                  /
                </span>{" "}
                para comandos rápidos!
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <FaroAIMessageItem
                key={m.id}
                message={m}
                onMentionClick={(cmd) => onSend(cmd)}
              />
            ))
          )}
          {isLoading && (
            <div className="flex items-center gap-2 text-xs font-black text-emerald-600 dark:text-emerald-400 pl-2">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>O Faro AI está a escrever...</span>
            </div>
          )}
        </div>

        {/* Command Dock */}
        <FaroAICommandDock onSend={onSend} isLoading={isLoading} />
      </motion.div>
    </AnimatePresence>
  );
};
