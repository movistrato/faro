"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle, AlertTriangle, Crown } from "lucide-react";
import { verifyStripeSession } from "@/actions/verify-stripe-session";
import { Button } from "@/components/ui/button";

type Status = "idle" | "verifying" | "success" | "error";

interface Props {
  sessionId: string;
}

export function StripeHandler({ sessionId }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("verifying");
  const [errorMsg, setErrorMsg] = useState("");

  const cleanUrl = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("session_id");
    router.replace(url.pathname + url.search);
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    async function verify() {
      const result = await verifyStripeSession(sessionId);
      if (cancelled) return;

      if ("success" in result && result.success) {
        setStatus("success");
      } else if ("message" in result) {
        setStatus("error");
        setErrorMsg(result.message);
      } else {
        setStatus("error");
        setErrorMsg("Erro inesperado ao verificar pagamento.");
      }
    }

    verify();

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  // Auto‑limpa a URL após feedback
  useEffect(() => {
    if (status === "success") {
      const timer = setTimeout(cleanUrl, 4000);
      return () => clearTimeout(timer);
    }
  }, [status, cleanUrl]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-sm rounded-[2rem] border-2 border-stone-200 border-b-8 bg-white p-8 text-center shadow-2xl animate-in zoom-in-95 fade-in duration-300">
        {status === "verifying" && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
              <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
            </div>
            <h3 className="text-xl font-black text-stone-800">
              A ativar PRO...
            </h3>
            <p className="mt-2 text-sm font-medium text-stone-500">
              Estamos a verificar o teu pagamento.
            </p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle className="h-8 w-8 text-emerald-500" />
            </div>
            <h3 className="text-xl font-black text-stone-800">
              PRO ativado! 🎉
            </h3>
            <p className="mt-2 text-sm font-medium text-stone-500">
              Já tens acesso a todas as funcionalidades PRO.
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
            <h3 className="text-xl font-black text-stone-800">
              Algo correu mal
            </h3>
            <p className="mt-2 text-sm font-medium text-red-500">{errorMsg}</p>
            <Button onClick={cleanUrl} className="mt-6 w-full" size="lg">
              Fechar
            </Button>
          </>
        )}

        {status === "success" && (
          <div className="mt-6 animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards duration-500 delay-500">
            <Button
              onClick={cleanUrl}
              variant="super"
              className="w-full"
              size="lg"
            >
              <Crown className="h-5 w-5 fill-amber-400 text-amber-500" />
              Ir para a loja
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
