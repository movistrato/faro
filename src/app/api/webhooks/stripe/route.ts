import * as Sentry from "@sentry/nextjs";
import { stripe } from "@/lib/stripe";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/db/drizzle";
import { userSubscriptions } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/*
 * WARNING: In-memory dedup is lost on cold start / redeploy.
 * For production with >1 instance, use a persistent store (Redis, DB).
 */
const processedEvents = new Map<string, number>();
const EVENT_CACHE_TTL = 5 * 60 * 1000;

function isEventProcessed(eventId: string): boolean {
  const cached = processedEvents.get(eventId);
  if (!cached) return false;
  if (Date.now() - cached > EVENT_CACHE_TTL) {
    processedEvents.delete(eventId);
    return false;
  }
  return true;
}

function markEventProcessed(eventId: string) {
  processedEvents.set(eventId, Date.now());
}

function getCurrentPeriodEnd(sub: Stripe.Subscription): Date {
  return new Date(sub.items.data[0].current_period_end * 1000);
}

function getPriceId(sub: Stripe.Subscription): string {
  return sub.items.data[0].price.id;
}

/**
 * Shared helper — updates a userSubscriptions row with fresh period/price data.
 */
async function updateSubscription(subscription: Stripe.Subscription) {
  await db
    .update(userSubscriptions)
    .set({
      stripePriceId: getPriceId(subscription),
      stripeCurrentPeriodEnd: getCurrentPeriodEnd(subscription),
    })
    .where(eq(userSubscriptions.stripeSubscriptionId, subscription.id));
}

export async function POST(req: Request) {
  const body = await req.text();
  const signature = headers().get("Stripe-Signature") as string;

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("Missing STRIPE_WEBHOOK_SECRET env var");
    return new NextResponse("Webhook not configured", { status: 500 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    Sentry.captureException(error);
    console.error("Webhook signature verification failed");
    return new NextResponse("Webhook Error", { status: 400 });
  }

  if (!event.id || isEventProcessed(event.id)) {
    return new NextResponse(null, { status: 200 });
  }

  markEventProcessed(event.id);

  try {
    switch (event.type) {
      // ===== New subscription purchased =====
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (!session?.metadata?.userId) {
          return new NextResponse("Missing user ID", { status: 400 });
        }

        if (!session.subscription) {
          return new NextResponse("No subscription ID", { status: 400 });
        }

        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string,
        );

        await db.insert(userSubscriptions).values({
          userId: session.metadata.userId,
          stripeSubscriptionId: subscription.id,
          stripeCustomerId: subscription.customer as string,
          stripePriceId: getPriceId(subscription),
          stripeCurrentPeriodEnd: getCurrentPeriodEnd(subscription),
        });

        break;
      }

      // ===== Successful renewal / invoice payment =====
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;

        const subField = invoice.parent?.subscription_details?.subscription;
        const subscriptionId =
          typeof subField === "string" ? subField : subField?.id;

        if (!subscriptionId) {
          return new NextResponse("No subscription ID", { status: 400 });
        }

        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        await updateSubscription(subscription);

        break;
      }

      // ===== Plan change (upgrade / downgrade / renewal) =====
      case "customer.subscription.updated": {
        const subUpdated = event.data.object as Stripe.Subscription;

        await updateSubscription(subUpdated);

        break;
      }

      // ===== Cancellation / expiration =====
      case "customer.subscription.deleted": {
        const subDeleted = event.data.object as Stripe.Subscription;

        /*
         * Set the period end to the actual end timestamp so
         * checkSubscription() (which adds a 1-day grace) sees
         * it as expired once that date + 1 day has passed.
         */
        await db
          .update(userSubscriptions)
          .set({
            stripeCurrentPeriodEnd: getCurrentPeriodEnd(subDeleted),
          })
          .where(eq(userSubscriptions.stripeSubscriptionId, subDeleted.id));

        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  } catch (error) {
    Sentry.captureException(error);
    console.error(`Webhook handler error for ${event.type}:`, error);
    return new NextResponse("Webhook Handler Error", { status: 500 });
  }

  return new NextResponse(null, { status: 200 });
}
