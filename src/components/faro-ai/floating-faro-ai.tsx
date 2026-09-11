"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { askFaroAI } from "@/actions/faro-ai-chat";
import { FaroAITrigger } from "./faro-ai-trigger";
import { FaroAIModal } from "./faro-ai-modal";
import type { ChatMessage } from "./faro-ai-message-item";

const ALLOWED_PREFIXES = [
  "/learn",
  "/leaderboard",
  "/quests",
  "/shop",
  "/profile",
  "/settings",
  "/docs",
  "/friends",
  "/notifications",
  "/reviews",
  "/support",
  "/vocabulary",
  "/courses",
  "/analytics",
  "/practice",
];

export const FloatingFaroAI = () => {
  const pathname = usePathname();
  const { userId, isLoaded } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<"general" | "grammar" | "conversation">(
    "general",
  );

  if (!isLoaded || !userId) return null;

  const isAllowed = ALLOWED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/"),
  );
  if (!isAllowed) return null;

  const handleSend = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await askFaroAI({
        question: text,
        currentPath: pathname,
        mode,
      });

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "faro",
        content: response,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "faro",
          content:
            "Tive um soluço mental momentâneo. Podes reformular a pergunta?",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <FaroAITrigger
        isOpen={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        currentPath={pathname}
      />
      <FaroAIModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        messages={messages}
        onSend={handleSend}
        isLoading={isLoading}
        mode={mode}
        setMode={setMode}
      />
    </>
  );
};
