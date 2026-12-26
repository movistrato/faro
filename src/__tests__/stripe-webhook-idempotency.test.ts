import { beforeEach, describe, expect, it, vi } from "vitest";

const { event } = vi.hoisted(() => ({
  event: {
    id: "evt_retry_after_failure",
    type: "customer.subscription.deleted",
    data: {
      object: {
        id: "sub_123",
        items: {
          data: [
            {
              current_period_end: 1_900_000_000,
              price: { id: "price_123" },
            },
          ],
        },
      },
    },
  },
}));

vi.mock("@sentry/nextjs", () => ({
  captureException: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: () => ({
    get: (name: string) => (name === "Stripe-Signature" ? "signature" : null),
  }),
}));

vi.mock("@/lib/stripe", () => ({
  stripe: {
    webhooks: {
      constructEvent: vi.fn(() => event),
    },
  },
}));

vi.mock("@/db/drizzle", () => ({
  db: {
    update: vi.fn(),
  },
}));

import { db } from "@/db/drizzle";
import { POST } from "@/app/api/webhooks/stripe/route";

describe("Stripe webhook idempotency", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_WEBHOOK_SECRET = "test-webhook-secret";

    const where = vi
      .fn()
      .mockRejectedValueOnce(new Error("temporary database failure"))
      .mockResolvedValue([]);
    vi.mocked(db.update).mockReturnValue({
      set: vi.fn().mockReturnValue({ where }),
    } as never);
  });

  it("retries an event after its database update failed", async () => {
    const request = () =>
      new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        body: "signed payload",
      });

    const firstResponse = await POST(request());
    const retryResponse = await POST(request());

    expect(firstResponse.status).toBe(500);
    expect(retryResponse.status).toBe(200);
    expect(db.update).toHaveBeenCalledTimes(2);
  });
});
