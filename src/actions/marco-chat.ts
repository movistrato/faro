"use server";

import { askFaroAI } from "./faro-ai-chat";

/**
 * @deprecated Use askFaroAI from "@/actions/faro-ai-chat"
 */
export async function askMarco(
  question: string,
  contextLanguage: string,
): Promise<string> {
  return askFaroAI({ question, contextLanguage });
}
