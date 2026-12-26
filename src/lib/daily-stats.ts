import "server-only";

import { format } from "date-fns";
import { db } from "@/db/drizzle";
import { userDailyStats } from "@/db/schema";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { actionError } from "@/lib/action-error";

const dailyStatsSchema = z.object({
  userId: z.string().min(1),
  xpGained: z.number().int().nonnegative(),
  lessonsCompleted: z.number().int().nonnegative(),
});

export const recordDailyStats = async (
  userId: string,
  xpGained: number,
  lessonsCompleted: number,
) => {
  const parsed = dailyStatsSchema.safeParse({
    userId,
    xpGained,
    lessonsCompleted,
  });

  if (!parsed.success) {
    return actionError("INVALID_PAYLOAD", "Daily statistics are invalid.");
  }

  try {
    const todayDate = format(new Date(), "yyyy-MM-dd");

    await db
      .insert(userDailyStats)
      .values({
        userId: parsed.data.userId,
        date: todayDate,
        xpGained: parsed.data.xpGained,
        lessonsCompleted: parsed.data.lessonsCompleted,
      })
      .onConflictDoUpdate({
        target: [userDailyStats.userId, userDailyStats.date],
        set: {
          xpGained: sql`${userDailyStats.xpGained} + ${parsed.data.xpGained}`,
          lessonsCompleted: sql`${userDailyStats.lessonsCompleted} + ${parsed.data.lessonsCompleted}`,
        },
      });

    return { success: true };
  } catch (error) {
    console.error("[RECORD_DAILY_STATS_ERROR]", error);
    return { error: "Failed to record daily stats" };
  }
};
