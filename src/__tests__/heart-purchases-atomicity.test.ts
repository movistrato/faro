import { beforeEach, describe, expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import { buyOneHeart, refillHearts } from "@/db/queries/users";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findProgress: vi.fn(),
  update: vi.fn(),
  updateSet: vi.fn(),
  updateWhere: vi.fn(),
  updateReturning: vi.fn(),
  createNotification: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
  const react = await importOriginal<typeof import("react")>();
  return { ...react, cache: <T>(fn: T) => fn };
});

vi.mock("@clerk/nextjs/server", () => ({
  auth: mocks.auth,
}));

vi.mock("@/db/drizzle", () => ({
  db: {
    query: { userProgress: { findFirst: mocks.findProgress } },
    update: mocks.update,
  },
}));

vi.mock("@/lib/notifications", () => ({
  createNotification: mocks.createNotification,
}));

vi.mock("@/lib/subscription", () => ({
  checkSubscription: vi.fn(),
  calculateIsPro: vi.fn(),
}));

describe("heart purchases are guarded atomically", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({ userId: "user-1" });
    mocks.findProgress.mockResolvedValue({
      userId: "user-1",
      hearts: 4,
      points: 100,
      lastHeartChange: null,
    });
    mocks.updateReturning.mockResolvedValue([{ hearts: 5, points: 80 }]);
    mocks.updateWhere.mockReturnValue({ returning: mocks.updateReturning });
    mocks.updateSet.mockReturnValue({ where: mocks.updateWhere });
    mocks.update.mockReturnValue({ set: mocks.updateSet });
    mocks.createNotification.mockResolvedValue(undefined);
  });

  it("only buys a heart if the update still leaves room and enough points", async () => {
    await buyOneHeart();

    const where = mocks.updateWhere.mock.calls[0][0];
    const query = new PgDialect().sqlToQuery(where);

    expect(query.sql).toContain('"hearts" <');
    expect(query.sql).toContain('"points" >=');
  });

  it("only refills from empty hearts when the balance can still pay", async () => {
    mocks.findProgress.mockResolvedValue({
      userId: "user-1",
      hearts: 0,
      points: 100,
      lastHeartChange: null,
    });

    await refillHearts();

    const where = mocks.updateWhere.mock.calls[0][0];
    const query = new PgDialect().sqlToQuery(where);

    expect(query.sql).toContain('"hearts" =');
    expect(query.sql).toContain('"points" >=');
  });

  it("reports the new heart cap after a competing purchase wins", async () => {
    mocks.findProgress
      .mockResolvedValueOnce({
        userId: "user-1",
        hearts: 4,
        points: 20,
        lastHeartChange: null,
      })
      .mockResolvedValueOnce({
        hearts: 5,
        points: 0,
      });
    mocks.updateReturning.mockResolvedValueOnce([]);

    const result = await buyOneHeart();

    expect(result).toEqual({ error: "hearts_full", hearts: 5 });
  });

  it("reports a completed refill instead of charging again after a race", async () => {
    mocks.findProgress
      .mockResolvedValueOnce({
        userId: "user-1",
        hearts: 0,
        points: 100,
        lastHeartChange: null,
      })
      .mockResolvedValueOnce({
        hearts: 5,
        points: 0,
      });
    mocks.updateReturning.mockResolvedValueOnce([]);

    const result = await refillHearts();

    expect(result).toEqual({ error: "has_hearts", hearts: 5 });
    expect(mocks.createNotification).not.toHaveBeenCalled();
  });
});
