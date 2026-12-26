import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordDailyStatsAction } from "@/actions/daily-stats";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  insert: vi.fn(),
  values: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: mocks.auth,
}));

vi.mock("@/db/drizzle", () => ({
  db: { insert: mocks.insert },
}));

describe("daily stats input validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({ userId: "user-1" });
    mocks.insert.mockReturnValue({ values: mocks.values });
    mocks.values.mockReturnValue({ onConflictDoUpdate: mocks.upsert });
    mocks.upsert.mockResolvedValue(undefined);
  });

  it("rejects negative XP before writing", async () => {
    const result = await recordDailyStatsAction(-1, 0);

    expect(result).toMatchObject({ success: false });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("rejects fractional lesson counts before writing", async () => {
    const result = await recordDailyStatsAction(0, 1.5);

    expect(result).toMatchObject({ success: false });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
