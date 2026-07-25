import { cache } from "react";
import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { userSubscriptions } from "@/db/schema";
import { stripe } from "@/lib/stripe";
import type { SubscriptionStatus } from "@/types";

export const DAY_IN_MS = 86_400_000;

/**
 * Retorna true se o userId atual está na lista de administradores.
 * Os admins têm PRO vitalício sem necessidade de subscrição Stripe.
 */
export function isAdminUser(userId: string): boolean {
  const allowedIds =
    process.env.ADMIN_ALLOWED_USER_IDS?.split(",").map((id) => id.trim()) || [];
  return allowedIds.includes(userId);
}

export const calculateIsPro = (
  subscription: SubscriptionStatus | null,
): boolean => {
  if (!subscription?.stripeCurrentPeriodEnd) return false;

  const periodEnd =
    subscription.stripeCurrentPeriodEnd instanceof Date
      ? subscription.stripeCurrentPeriodEnd
      : new Date(subscription.stripeCurrentPeriodEnd);

  return periodEnd.getTime() + DAY_IN_MS > Date.now();
};

/**
 * Checks whether the current authenticated user holds an active PRO subscription.
 *
 * Admins (definidos em ADMIN_ALLOWED_USER_IDS) recebem PRO vitalício.
 *
 * WHY the 1-day grace period:
 * Stripe webhooks can arrive with a slight delay on renewal. Without a buffer,
 * a user whose subscription renews at midnight could briefly lose PRO access
 * until the webhook lands. The DAY_IN_MS cushion prevents this edge case.
 */
export const checkSubscription = cache(async (): Promise<boolean> => {
  const { userId } = await auth();
  if (!userId) return false;

  // Admins têm PRO vitalício
  if (isAdminUser(userId)) return true;

  const subscription = await db.query.userSubscriptions.findFirst({
    where: eq(userSubscriptions.userId, userId),
  });

  return calculateIsPro(subscription ?? null);
});

export interface SubscriptionDetails {
  isPro: boolean;
  isAdmin: boolean;
  plan: "pro" | "free" | "admin";
  /** Fim do período atual (apenas PRO pagante) */
  currentPeriodEnd: Date | null;
  /** Se vai cancelar no fim do período */
  cancelAtPeriodEnd: boolean;
  /** Status Stripe (active, past_due, canceled, etc.) */
  stripeStatus: string | null;
  /** Últimos 4 dígitos do cartão */
  cardLast4: string | null;
  /** Bandeira do cartão */
  cardBrand: string | null;
}

/**
 * Retorna detalhes completos da subscrição do utilizador autenticado.
 * Query à Stripe API para dados frescos (não usa cache da BD).
 */
export const getSubscriptionDetails = cache(
  async (): Promise<SubscriptionDetails> => {
    const { userId } = await auth();
    if (!userId) {
      return {
        isPro: false,
        isAdmin: false,
        plan: "free",
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        stripeStatus: null,
        cardLast4: null,
        cardBrand: null,
      };
    }

    const isAdmin = isAdminUser(userId);
    if (isAdmin) {
      return {
        isPro: true,
        isAdmin: true,
        plan: "admin",
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        stripeStatus: "active",
        cardLast4: null,
        cardBrand: null,
      };
    }

    const sub = await db.query.userSubscriptions.findFirst({
      where: eq(userSubscriptions.userId, userId),
    });

    if (!sub?.stripeSubscriptionId) {
      return {
        isPro: false,
        isAdmin: false,
        plan: "free",
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        stripeStatus: null,
        cardLast4: null,
        cardBrand: null,
      };
    }

    const isPro = calculateIsPro(sub);

    try {
      const stripeSub = await stripe.subscriptions.retrieve(
        sub.stripeSubscriptionId,
      );

      let cardLast4: string | null = null;
      let cardBrand: string | null = null;

      if (stripeSub.default_payment_method) {
        const pm =
          typeof stripeSub.default_payment_method === "string"
            ? await stripe.paymentMethods.retrieve(
                stripeSub.default_payment_method,
              )
            : stripeSub.default_payment_method;
        if (pm.card) {
          cardLast4 = pm.card.last4;
          cardBrand = pm.card.brand;
        }
      }

      return {
        isPro,
        isAdmin: false,
        plan: isPro ? "pro" : "free",
        currentPeriodEnd: new Date(
          stripeSub.items.data[0].current_period_end * 1000,
        ),
        cancelAtPeriodEnd: stripeSub.cancel_at_period_end,
        stripeStatus: stripeSub.status,
        cardLast4,
        cardBrand,
      };
    } catch {
      // Stripe API error — fallback aos dados da BD
      return {
        isPro,
        isAdmin: false,
        plan: isPro ? "pro" : "free",
        currentPeriodEnd: sub.stripeCurrentPeriodEnd ?? null,
        cancelAtPeriodEnd: false,
        stripeStatus: null,
        cardLast4: null,
        cardBrand: null,
      };
    }
  },
);
