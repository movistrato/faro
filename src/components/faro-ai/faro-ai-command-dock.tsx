"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Mic, MicOff, AtSign, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CommandDockProps {
  onSend: (text: string) => void;
  isLoading: boolean;
}

const DISCORD_MENTIONS = [
  {
    trigger: "@Faro",
    label: "Faro",
    desc: "Conversa e dúvidas gerais",
    color: "bg-[#5865F2]/20 text-[#5865F2]",
    icon: "@",
  },
  {
    trigger: "@Gramática",
    label: "Gramática",
    desc: "Regras e tempos verbais",
    color: "bg-purple-500/20 text-purple-600 dark:text-purple-400",
    icon: "@",
  },
  {
    trigger: "@Traduzir",
    label: "Traduzir",
    desc: "Tradução com contexto",
    color: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400",
    icon: "@",
  },
  {
    trigger: "/dica",
    label: "Dica",
    desc: "Dica rápida de memorização",
    color: "bg-amber-500/20 text-amber-600 dark:text-amber-400",
    icon: "/",
  },
  {
    trigger: "/cultura",
    label: "Cultura",
    desc: "Curiosidades do país",
    color: "bg-sky-500/20 text-sky-600 dark:text-sky-400",
    icon: "/",
  },
  {
    trigger: "/suporte",
    label: "Suporte",
    desc: "Reportar bug ou erro",
    color: "bg-rose-500/20 text-rose-600 dark:text-rose-400",
    icon: "/",
  },
];

export const FaroAICommandDock = ({ onSend, isLoading }: CommandDockProps) => {
  const [text, setText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Check if cursor is on @ or / to show Discord-style autocomplete
  useEffect(() => {
    const lastWord = text.split(" ").pop() || "";
    if (lastWord.startsWith("@") || lastWord.startsWith("/")) {
      setShowMenu(true);
    } else {
      setShowMenu(false);
    }
  }, [text]);

  const insertMention = (trigger: string) => {
    const words = text.split(" ");
    words.pop();
    const prefix = words.length > 0 ? words.join(" ") + " " : "";
    setText(`${prefix}${trigger} `);
    setShowMenu(false);
    inputRef.current?.focus();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || isLoading) return;
    onSend(text.trim());
    setText("");
    setShowMenu(false);
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;
    if (isRecording) {
      setIsRecording(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "pt-PT";
    rec.onstart = () => setIsRecording(true);
    rec.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setIsRecording(false);
    };
    rec.onerror = () => setIsRecording(false);
    rec.onend = () => setIsRecording(false);
    rec.start();
  };

  return (
    <div className="relative p-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t-2 border-stone-200 dark:border-slate-800 flex flex-col gap-2 shrink-0">
      {/* Discord-Style Autocomplete Floating Menu */}
      {showMenu && (
        <div className="absolute bottom-full left-3 right-3 mb-2 bg-white dark:bg-slate-900 border-2 border-stone-200 dark:border-slate-700 rounded-2xl shadow-2xl p-1.5 flex flex-col gap-1 z-30 max-h-48 overflow-y-auto">
          <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-stone-400">
            Sugestões interativas do Faro
          </div>
          {DISCORD_MENTIONS.map((item) => (
            <button
              key={item.trigger}
              type="button"
              onClick={() => insertMention(item.trigger)}
              className="flex items-center justify-between p-2 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 text-left transition-colors group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded-md font-black text-xs ${item.color}`}
                >
                  {item.trigger}
                </span>
                <span className="text-xs font-bold text-stone-700 dark:text-slate-200">
                  {item.label}
                </span>
              </div>
              <span className="text-[11px] text-stone-400 group-hover:text-stone-600 dark:group-hover:text-slate-300">
                {item.desc}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Discord Quick Action Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {DISCORD_MENTIONS.slice(0, 4).map((m) => (
          <button
            key={m.trigger}
            type="button"
            onClick={() => insertMention(m.trigger)}
            className={`px-2.5 py-1 rounded-full text-xs font-black border transition-all active:scale-95 flex items-center gap-1 shrink-0 ${m.color} border-current/20 hover:border-current`}
          >
            <span>{m.icon}</span>
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="relative flex items-center gap-2"
      >
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escreve @ ou / para menções..."
            disabled={isLoading}
            className="w-full h-12 pl-4 pr-10 rounded-2xl bg-stone-100 dark:bg-slate-800 border-2 border-stone-200 dark:border-slate-700 font-bold text-sm text-stone-800 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:border-[#58cc02] focus:bg-white dark:focus:bg-slate-900 transition-all"
          />
          <button
            type="button"
            onClick={handleVoiceInput}
            title={isRecording ? "A ouvir..." : "Falar por voz"}
            className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-xl transition-all ${
              isRecording
                ? "text-rose-500 animate-pulse bg-rose-100 dark:bg-rose-950"
                : "text-stone-400 hover:text-stone-600"
            }`}
          >
            {isRecording ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>
        </div>

        <Button
          type="submit"
          disabled={!text.trim() || isLoading}
          className="h-12 w-12 rounded-2xl bg-[#58cc02] hover:bg-[#46a302] text-white border-b-4 border-[#46a302] active:border-b-0 active:translate-y-1 transition-all p-0 flex items-center justify-center shrink-0 shadow-md"
        >
          {isLoading ? (
            <Sparkles className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </Button>
      </form>
    </div>
  );
};
