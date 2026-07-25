"use server";

import { auth } from "@clerk/nextjs/server";
import * as Sentry from "@sentry/nextjs";
import { stripe } from "@/lib/stripe";
import { db } from "@/db/drizzle";
import { userSubscriptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { actionError } from "@/lib/action-error";

/**
 * Fallback pós-checkout: verifica a sessão Stripe diretamente.
 *
 * WHY: O webhook pode demorar alguns segundos a chegar. Esta função
 * é chamada do lado do cliente quando o Stripe redireciona para
 * /shop?session_id=cs_test_..., garantindo que o registo é criado
 * de imediato. Se o webhook já o fez (upsert), é idempotente.
 */
export async function verifyStripeSession(sessionId: string) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return actionError("UNAUTHORIZED", "Não estás autenticado");
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription"],
    });

    if (session.metadata?.userId !== userId) {
      return actionError("FORBIDDEN", "Esta sessão não te pertence");
    }

    if (
      session.payment_status !== "paid" &&
      session.payment_status !== "no_payment_required"
    ) {
      return actionError("BAD_REQUEST", "Pagamento ainda não foi concluído");
    }

    const subscription = session.subscription as string | null;
    if (!subscription) {
      return actionError("BAD_REQUEST", "Sessão sem subscrição");
    }

    const sub = await stripe.subscriptions.retrieve(subscription);

    const existing = await db.query.userSubscriptions.findFirst({
      where: eq(userSubscriptions.userId, userId),
    });

    if (existing) {
      // Webhook já tratou — atualiza para garantir que está fresco
      await db
        .update(userSubscriptions)
        .set({
          stripeSubscriptionId: sub.id,
          stripePriceId: sub.items.data[0].price.id,
          stripeCurrentPeriodEnd: new Date(
            sub.items.data[0].current_period_end * 1000,
          ),
        })
        .where(eq(userSubscriptions.userId, userId));
    } else {
      // Webhook ainda não bateu — cria o registo
      await db.insert(userSubscriptions).values({
        userId,
        stripeSubscriptionId: sub.id,
        stripeCustomerId: sub.customer as string,
        stripePriceId: sub.items.data[0].price.id,
        stripeCurrentPeriodEnd: new Date(
          sub.items.data[0].current_period_end * 1000,
        ),
      });
    }

    return { success: true as const };
  } catch (error) {
    Sentry.captureException(error);
    console.error("VERIFY_STRIPE_SESSION_ERROR:", error);
    return actionError("SERVER_ERROR", "Erro ao verificar pagamento");
  }
}
