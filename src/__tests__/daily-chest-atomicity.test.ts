import { beforeEach, describe, expect, it, vi } from "vitest";
import { claimDailyChestReward } from "@/actions/user-progress";
import { userDailyStats, userProgress } from "@/db/schema";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  rateLimit: vi.fn(),
  checkSubscription: vi.fn(),
  findTodayStats: vi.fn(),
  transaction: vi.fn(),
  update: vi.fn(),
  addPoints: vi.fn(),
  getTranslations: vi.fn(),
  getDailyQuests: vi.fn(),
  getQuestProgress: vi.fn(),
  createNotification: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: mocks.auth,
  currentUser: vi.fn(),
}));

vi.mock("@/db/drizzle", () => ({
  db: {
    query: { userDailyStats: { findFirst: mocks.findTodayStats } },
    transaction: mocks.transaction,
    update: mocks.update,
  },
}));

vi.mock("@/db/queries", () => ({
  getUserProgress: vi.fn(),
  upsertChallengeProgress: vi.fn(),
  reduceHearts: vi.fn(),
  addPoints: mocks.addPoints,
  createUserProgress: vi.fn(),
  refillHearts: vi.fn(),
  buyOneHeart: vi.fn(),
  updateUserInfo: vi.fn(),
  updateStreak: vi.fn(),
  consumeXpBoost: vi.fn(),
  consumeHeartShield: vi.fn(),
  checkStreakReset: vi.fn(),
  logMistake: vi.fn(),
  resolveMistake: vi.fn(),
  completeClinicLesson: vi.fn(),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: mocks.getTranslations,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/notifications", () => ({
  createNotification: mocks.createNotification,
}));

vi.mock("@/lib/daily-stats", () => ({
  recordDailyStats: vi.fn(),
}));

vi.mock("@/lib/subscription", () => ({
  checkSubscription: mocks.checkSubscription,
}));

vi.mock("@/lib/ratelimit", () => ({
  gameplayRateLimit: { limit: mocks.rateLimit },
}));

vi.mock("@/lib/quests", () => ({
  getDailyQuests: mocks.getDailyQuests,
  getQuestProgress: mocks.getQuestProgress,
}));

describe("claimDailyChestReward atomicity", () => {
  let chestClaimed: boolean;
  let points: number;
  let totalXpEarned: number;
  let progressMissing: boolean;

  beforeEach(() => {
    vi.clearAllMocks();
    chestClaimed = false;
    points = 20;
    totalXpEarned = 70;
    progressMissing = false;

    mocks.auth.mockResolvedValue({ userId: "user-1" });
    mocks.rateLimit.mockResolvedValue({ success: true });
    mocks.findTodayStats.mockResolvedValue({
      id: 5,
      userId: "user-1",
      date: new Date().toISOString().slice(0, 10),
      chestClaimed: false,
      lessonsCompleted: 3,
      xpGained: 0,
    });
    mocks.getTranslations.mockResolvedValue((key: string) => key);
    mocks.getDailyQuests.mockReturnValue([
      { type: "lesson", target: 1 },
      { type: "xp", target: 1 },
      { type: "practice", target: 1 },
    ]);
    mocks.getQuestProgress.mockReturnValue(1);
    mocks.addPoints.mockResolvedValue({ points: 70, totalXpEarned: 120 });
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.update.mockReturnValue({
      set: () => ({ where: () => Promise.resolve([]) }),
    });

    mocks.transaction.mockImplementation(
      async (run: (tx: { update: (table: unknown) => unknown }) => unknown) => {
        const previousClaimed = chestClaimed;
        const previousPoints = points;
        const previousTotalXp = totalXpEarned;
        let updateNumber = 0;
        const tx = {
          update: (table: unknown) => ({
            set: () => ({
              where: () => ({
                returning: async () => {
                  updateNumber += 1;
                  if (table === userDailyStats && updateNumber === 1) {
                    if (chestClaimed) return [];
                    chestClaimed = true;
                    return [{ id: 5 }];
                  }
                  if (table === userProgress && updateNumber === 2) {
                    if (progressMissing) return [];
                    points += 50;
                    totalXpEarned += 50;
                    return [{ points, totalXpEarned }];
                  }
                  return [];
                },
              }),
            }),
          }),
        };

        try {
          return (await run(tx)) as never;
        } catch (error) {
          chestClaimed = previousClaimed;
          points = previousPoints;
          totalXpEarned = previousTotalXp;
          throw error;
        }
      },
    );
  });

  it("awards the chest once when two requests race", async () => {
    const results = await Promise.all([
      claimDailyChestReward(),
      claimDailyChestReward(),
    ]);

    expect(results.filter((result) => result.success)).toHaveLength(1);
    expect(results.filter((result) => !result.success)).toMatchObject([
      { success: false, code: "CONFLICT" },
    ]);
    expect(points).toBe(70);
    expect(totalXpEarned).toBe(120);
    expect(mocks.addPoints).not.toHaveBeenCalled();
  });

  it("rolls back the claim if the progress update cannot be made", async () => {
    progressMissing = true;

    await expect(claimDailyChestReward()).rejects.toThrow(
      "User progress not found",
    );
    expect(chestClaimed).toBe(false);
    expect(points).toBe(20);

    progressMissing = false;
    const retry = await claimDailyChestReward();

    expect(retry).toMatchObject({ success: true, reward: 50 });
    expect(chestClaimed).toBe(true);
    expect(points).toBe(70);
  });
});
