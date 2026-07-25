import { NextResponse } from "next/server";
import { db } from "@/db/drizzle";
import { knowledgePosts } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const maxDuration = 60;

/**
 * CRON endpoint for feed content ingestion.
 *
 * NOW: This endpoint is a passthrough — the actual content pipeline runs
 * as a Python script (scripts/content_pipeline.py) that:
 *   1. Scrapes Wikipedia, Reddit, News APIs for real content
 *   2. Translates to target languages
 *   3. Inserts directly into knowledge_posts via Supabase REST API
 *
 * This endpoint exists to:
 *   - Validate the cron secret (security)
 *   - Run any cleanup tasks after ingestion
 *   - Return a health status of the feed
 *
 * The Python pipeline can call this after completion to trigger
 * post-processing (e.g., cache warming, index refresh).
 */
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (
    authHeader !== `Bearer ${process.env.CRON_SECRET}` &&
    process.env.NODE_ENV === "production"
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Count current approved posts per language for monitoring
    const stats = await db
      .select({
        language: knowledgePosts.targetLanguage,
        count: sql<number>`COUNT(*)`,
      })
      .from(knowledgePosts)
      .where(eq(knowledgePosts.status, "APPROVED"))
      .groupBy(knowledgePosts.targetLanguage)
      .orderBy(knowledgePosts.targetLanguage);

    return NextResponse.json({
      success: true,
      message:
        "Content ingestion is handled by the Python pipeline (scripts/content_pipeline.py). This endpoint is for monitoring only.",
      stats: stats.map((s) => ({
        language: s.language,
        approvedPosts: s.count,
      })),
      total: stats.reduce((acc, s) => acc + s.count, 0),
    });
  } catch (error: any) {
    console.error("[CRON_INGEST_ERROR]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
