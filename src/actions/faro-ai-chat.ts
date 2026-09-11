"use server";

import { auth } from "@clerk/nextjs/server";
import { generateTextWithFallback } from "@/lib/ai-manager";
import { aiTutorRateLimit } from "@/lib/ratelimit";
import { z } from "zod";

export interface FaroAIChatPayload {
  question: string;
  contextLanguage?: string;
  currentPath?: string;
  mode?: "general" | "grammar" | "conversation";
}

const RequestSchema = z.object({
  question: z.string().trim().min(1).max(600),
  contextLanguage: z.string().default("Vários Idiomas"),
  currentPath: z.string().optional().default("/"),
  mode: z.enum(["general", "grammar", "conversation"]).default("general"),
});

export async function askFaroAI(
  payload: FaroAIChatPayload | string,
  langContext = "Vários Idiomas",
): Promise<string> {
  const normalizedPayload =
    typeof payload === "string"
      ? { question: payload, contextLanguage: langContext }
      : payload;

  const validation = RequestSchema.safeParse(normalizedPayload);
  if (!validation.success) {
    return "A tua mensagem é demasiado longa ou inválida. Tenta formular uma pergunta mais breve!";
  }

  const { question, contextLanguage, currentPath, mode } = validation.data;
  const { userId } = await auth();

  if (!userId) {
    return "Precisas de ter sessão iniciada para aprenderes comigo!";
  }

  const { success } = await aiTutorRateLimit.limit(userId);
  if (!success) {
    return "Upa! Estamos a conversar muito depressa. Vou afiar as minhas penas e beber um café. Volta daqui a uns instantes! ☕";
  }

  const systemPrompt = `Tu és o **Faro AI**, a mascote e guardião inteligente da app Faro (plataforma de aprendizagem de idiomas gamificada).
És extremamente culto, carismático, espirituoso e incentivador.

CONTEXTO ATUAL:
- Idioma de estudo ativo: ${contextLanguage}
- Página atual do utilizador: ${currentPath}
- Modo selecionado: ${mode}

DIRETRIZES FUNDAMENTAIS:
1. **Mestre Linguístico e Cultural**:
   - Responde com clareza cristalina a dúvidas de gramática, vocabulário, gírias e costumes.
   - Dá sempre 1 ou 2 exemplos práticos em bullet points com a respetiva tradução.
2. **Navegador Faro**:
   - Conheces cada detalhe da app (Ligas, Corações, XP, Quests diárias, Loja de Gemas, Prática e Flashcards).
   - Se o utilizador perguntar por suporte técnico: [ABRIR TICKET DE SUPORTE](/support)
   - Se perguntar por documentação/guias: [LER DOCUMENTAÇÃO](/docs)
   - Se quiser avaliar a plataforma: [DEIXAR AVALIAÇÃO](/reviews)
3. **Comandos Rápidos (/slash)**:
   - Quando mencionares comandos na tua resposta, coloca sempre com crases: \`/dica\`, \`/cultura\`, \`/traduzir\`, \`/suporte\`, \`/docs\`.
4. **Tom e Idioma**:
   - Fala em Português de Portugal (PT-PT).
   - Sê conciso, direto e entusiasmante. Usa formatação Markdown elegante.`;

  try {
    const responseText = await generateTextWithFallback(
      question,
      systemPrompt,
      { temperature: mode === "grammar" ? 0.3 : 0.7 },
    );
    return responseText;
  } catch (error) {
    console.error("[Faro AI Chat Error]:", error);
    return "Houve uma pequena turbulência na ligação às nuvens! Podes tentar perguntar novamente?";
  }
}
