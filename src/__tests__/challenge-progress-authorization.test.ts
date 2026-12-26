import { beforeEach, describe, expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import { upsertChallengeProgress } from "@/db/queries/challenges";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findProgress: vi.fn(),
  update: vi.fn(),
  updateSet: vi.fn(),
  updateWhere: vi.fn(),
  insert: vi.fn(),
  values: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: mocks.auth,
}));

vi.mock("@/db/drizzle", () => ({
  db: {
    query: { challengeProgress: { findFirst: mocks.findProgress } },
    update: mocks.update,
    insert: mocks.insert,
  },
}));

describe("challenge progress authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({ userId: "user-1" });
    mocks.findProgress.mockResolvedValue(undefined);
    mocks.update.mockReturnValue({ set: mocks.updateSet });
    mocks.updateSet.mockReturnValue({ where: mocks.updateWhere });
    mocks.updateWhere.mockResolvedValue(undefined);
    mocks.insert.mockReturnValue({ values: mocks.values });
    mocks.values.mockResolvedValue(undefined);
  });

  it("only searches progress belonging to the authenticated user", async () => {
    await upsertChallengeProgress(42);

    const where = mocks.findProgress.mock.calls[0][0].where;
    const query = new PgDialect().sqlToQuery(where);

    expect(query.sql).toContain('"challenge_id" =');
    expect(query.sql).toContain('"user_id" =');
    expect(query.params).toEqual([42, "user-1"]);
  });

  it("rejects unauthenticated callers before querying progress", async () => {
    mocks.auth.mockResolvedValue({ userId: null });

    await expect(upsertChallengeProgress(42)).rejects.toThrow("Unauthorized");
    expect(mocks.findProgress).not.toHaveBeenCalled();
  });
});
