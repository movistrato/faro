"use client";

import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { Volume2, Copy, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export interface ChatMessage {
  id: string;
  role: "user" | "faro";
  content: string;
}

interface MessageItemProps {
  message: ChatMessage;
  onMentionClick?: (text: string) => void;
}

export const FaroAIMessageItem = ({
  message,
  onMentionClick,
}: MessageItemProps) => {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const cleanText = message.content
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_#`@]/g, "");
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = "pt-PT";
      window.speechSynthesis.speak(utterance);
    }
  };

  // Render text with clickable Discord-style @mention and /command badges
  const renderFormattedContent = (content: string) => {
    const parts = content.split(/(@\w+|\/[\w-]+)/g);
    return parts.map((part, i) => {
      if (part.startsWith("@")) {
        return (
          <button
            key={i}
            type="button"
            onClick={() => onMentionClick?.(part)}
            className="bg-[#5865F2]/20 hover:bg-[#5865F2]/35 text-[#5865F2] dark:text-[#94a3f8] font-black px-1.5 py-0.5 mx-0.5 rounded cursor-pointer transition-all active:scale-95 inline-flex items-center shadow-xs"
          >
            {part}
          </button>
        );
      }
      if (part.startsWith("/")) {
        return (
          <button
            key={i}
            type="button"
            onClick={() => onMentionClick?.(part)}
            className="bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-600 dark:text-emerald-400 font-black px-1.5 py-0.5 mx-0.5 rounded cursor-pointer transition-all active:scale-95 inline-flex items-center shadow-xs"
          >
            {part}
          </button>
        );
      }
      return part;
    });
  };

  return (
    <div
      className={`flex w-full gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
    >
      {!isUser && (
        <div className="relative w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center shrink-0 mt-1 shadow-sm overflow-hidden">
          <Image
            src="/mascot.svg"
            alt="Faro"
            fill
            className="object-contain p-0.5"
            onError={(e) => {
              e.currentTarget.src = "/faro_icon.png";
            }}
          />
        </div>
      )}

      <div className="flex flex-col gap-1 max-w-[85%]">
        <div
          className={`px-4 py-3 rounded-2xl shadow-sm text-sm ${
            isUser
              ? "bg-[#58cc02] border-[#46a302] border-b-4 text-white rounded-tr-none font-bold"
              : "bg-white dark:bg-slate-900 border-2 border-stone-200 dark:border-slate-800 border-b-4 rounded-tl-none text-stone-800 dark:text-slate-100 font-medium"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap leading-relaxed m-0">
              {renderFormattedContent(message.content)}
            </p>
          ) : (
            <ReactMarkdown
              components={{
                p: ({ children }) => (
                  <p className="mb-2 last:mb-0 leading-relaxed">
                    {typeof children === "string"
                      ? renderFormattedContent(children)
                      : children}
                  </p>
                ),
                code: ({ children }) => {
                  const str = String(children);
                  if (str.startsWith("@") || str.startsWith("/")) {
                    return renderFormattedContent(str);
                  }
                  return (
                    <code className="bg-stone-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {children}
                    </code>
                  );
                },
                a: ({ href, children }) => {
                  const text = children?.toString() || "";
                  if (href === "/support" || text.includes("SUPORTE")) {
                    return (
                      <Link
                        href="/support"
                        className="mt-3 block bg-rose-500 hover:bg-rose-600 text-white font-black text-center py-2.5 px-4 rounded-xl border-b-4 border-rose-700 active:border-b-0 transition-all no-underline shadow-sm"
                      >
                        🛠️ Abrir Ticket de Suporte
                      </Link>
                    );
                  }
                  if (href === "/docs" || text.includes("DOCUMENTAÇÃO")) {
                    return (
                      <Link
                        href="/docs"
                        className="mt-3 block bg-[#58cc02] hover:bg-[#46a302] text-white font-black text-center py-2.5 px-4 rounded-xl border-b-4 border-[#3e9202] active:border-b-0 transition-all no-underline shadow-sm"
                      >
                        📖 Explorar Documentação
                      </Link>
                    );
                  }
                  if (href === "/reviews" || text.includes("AVALIAÇÃO")) {
                    return (
                      <Link
                        href="/reviews"
                        className="mt-3 block bg-amber-500 hover:bg-amber-600 text-white font-black text-center py-2.5 px-4 rounded-xl border-b-4 border-amber-700 active:border-b-0 transition-all no-underline shadow-sm"
                      >
                        ⭐ Deixar Avaliação
                      </Link>
                    );
                  }
                  return (
                    <Link
                      href={href || "#"}
                      className="text-emerald-500 font-bold underline hover:text-emerald-400"
                    >
                      {children}
                    </Link>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>

        {!isUser && (
          <div className="flex items-center gap-1 pl-1 text-stone-400">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleSpeak}
              title="Ouvir pronúncia"
              className="h-6 w-6 rounded-lg hover:bg-stone-200/60 dark:hover:bg-slate-800"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCopy}
              title="Copiar resposta"
              className="h-6 w-6 rounded-lg hover:bg-stone-200/60 dark:hover:bg-slate-800"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
