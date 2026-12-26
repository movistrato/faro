import * as Sentry from "@sentry/nextjs";
import { stripe } from "@/lib/stripe";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/db/drizzle";
import { stripeWebhookEvents, userSubscriptions } from "@/db/schema";
import { and, eq, isNull, lt } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function claimEvent(eventId: string): Promise<boolean> {
  const [inserted] = await db
    .insert(stripeWebhookEvents)
    .values({ eventId })
    .onConflictDoNothing()
    .returning({ eventId: stripeWebhookEvents.eventId });

  if (inserted) return true;

  const [reclaimed] = await db
    .update(stripeWebhookEvents)
    .set({ attemptedAt: new Date() })
    .where(
      and(
        eq(stripeWebhookEvents.eventId, eventId),
        isNull(stripeWebhookEvents.processedAt),
        lt(
          stripeWebhookEvents.attemptedAt,
          new Date(Date.now() - 5 * 60 * 1000),
        ),
      ),
    )
    .returning({ eventId: stripeWebhookEvents.eventId });

  return Boolean(reclaimed);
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

  if (!event.id) {
    return new NextResponse("Missing event ID", { status: 400 });
  }

  try {
    if (!(await claimEvent(event.id))) {
      return new NextResponse(null, { status: 200 });
    }
  } catch (error) {
    Sentry.captureException(error);
    console.error("Could not claim Stripe webhook event:", error);
    return new NextResponse("Webhook Handler Error", { status: 500 });
  }

  try {
    switch (event.type) {
      // ===== New subscription purchased =====
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (!session?.metadata?.userId) {
          await db
            .delete(stripeWebhookEvents)
            .where(eq(stripeWebhookEvents.eventId, event.id));
          return new NextResponse("Missing user ID", { status: 400 });
        }

        if (!session.subscription) {
          await db
            .delete(stripeWebhookEvents)
            .where(eq(stripeWebhookEvents.eventId, event.id));
          return new NextResponse("No subscription ID", { status: 400 });
        }

        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string,
        );

        await db
          .insert(userSubscriptions)
          .values({
            userId: session.metadata.userId,
            stripeSubscriptionId: subscription.id,
            stripeCustomerId: subscription.customer as string,
            stripePriceId: getPriceId(subscription),
            stripeCurrentPeriodEnd: getCurrentPeriodEnd(subscription),
          })
          .onConflictDoNothing();

        break;
      }

      // ===== Successful renewal / invoice payment =====
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;

        const subField = invoice.parent?.subscription_details?.subscription;
        const subscriptionId =
          typeof subField === "string" ? subField : subField?.id;

        if (!subscriptionId) {
          await db
            .delete(stripeWebhookEvents)
            .where(eq(stripeWebhookEvents.eventId, event.id));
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

    await db
      .update(stripeWebhookEvents)
      .set({ processedAt: new Date() })
      .where(eq(stripeWebhookEvents.eventId, event.id));
  } catch (error) {
    try {
      await db
        .delete(stripeWebhookEvents)
        .where(eq(stripeWebhookEvents.eventId, event.id));
    } catch (cleanupError) {
      Sentry.captureException(cleanupError);
      console.error(
        "Could not release failed Stripe webhook event:",
        cleanupError,
      );
    }

    Sentry.captureException(error);
    console.error(`Webhook handler error for ${event.type}:`, error);
    return new NextResponse("Webhook Handler Error", { status: 500 });
  }

  return new NextResponse(null, { status: 200 });
}
