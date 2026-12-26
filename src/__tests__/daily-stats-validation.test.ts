import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordDailyStats } from "@/lib/daily-stats";

const mocks = vi.hoisted(() => ({
  insert: vi.fn(),
  values: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/db/drizzle", () => ({
  db: { insert: mocks.insert },
}));

describe("daily stats input validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.insert.mockReturnValue({ values: mocks.values });
    mocks.values.mockReturnValue({ onConflictDoUpdate: mocks.upsert });
    mocks.upsert.mockResolvedValue(undefined);
  });

  it("rejects negative XP before writing", async () => {
    const result = await recordDailyStats("user-1", -1, 0);

    expect(result).toMatchObject({ success: false });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("rejects fractional lesson counts before writing", async () => {
    const result = await recordDailyStats("user-1", 0, 1.5);

    expect(result).toMatchObject({ success: false });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("uses the authenticated caller's user id for a valid update", async () => {
    const result = await recordDailyStats("user-1", 10, 0);

    expect(result).toEqual({ success: true });
    expect(mocks.values).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-1", xpGained: 10 }),
    );
  });
});
