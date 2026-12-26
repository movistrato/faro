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
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { db } from "@/db/drizzle";
import { POST } from "@/app/api/webhooks/stripe/route";

describe("Stripe webhook idempotency", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_WEBHOOK_SECRET = "test-webhook-secret";

    const updateWhere = vi
      .fn()
      .mockRejectedValueOnce(new Error("temporary database failure"))
      .mockImplementation(() => ({
        returning: vi.fn().mockResolvedValue([]),
      }));
    vi.mocked(db.update).mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: updateWhere,
      }),
    } as never);

    vi.mocked(db.insert).mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoNothing: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ eventId: event.id }]),
        }),
      }),
    } as never);

    vi.mocked(db.delete).mockReturnValue({
      where: vi.fn().mockResolvedValue([]),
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
    expect(db.insert).toHaveBeenCalledTimes(2);
    expect(db.delete).toHaveBeenCalledTimes(1);
    expect(db.update).toHaveBeenCalledTimes(3);
  });

  it("does not process an event that was already completed", async () => {
    vi.mocked(db.update).mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([]),
        }),
      }),
    } as never);

    const returning = vi
      .fn()
      .mockResolvedValueOnce([{ eventId: event.id }])
      .mockResolvedValueOnce([]);

    vi.mocked(db.insert).mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoNothing: vi.fn().mockReturnValue({ returning }),
      }),
    } as never);

    const request = () =>
      new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        body: "signed payload",
      });

    const firstResponse = await POST(request());
    const duplicateResponse = await POST(request());

    expect(firstResponse.status).toBe(200);
    expect(duplicateResponse.status).toBe(200);
    expect(db.update).toHaveBeenCalledTimes(3);
  });
});
