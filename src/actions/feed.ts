"use server";

import { db } from "@/db/drizzle";
import {
  knowledgeLikes,
  knowledgeSaves,
  knowledgePosts,
  userReadHistory,
  feedCategoryWeights,
  follows,
  userProgress,
} from "@/db/schema";
import { auth } from "@clerk/nextjs/server";
import { eq, and, notInArray, inArray, desc, sql } from "drizzle-orm";
import { cache } from "react";
import { createConversation, sendMessage } from "./messages";

// ============================================================================
// CATEGORY WEIGHT TRACKER
// ============================================================================

/**
 * Atualiza o peso da categoria de um post para o user.
 * Chamado automaticamente por toggleLike e toggleSave.
 *
 * Algoritmo: conta quantos likes + saves o user tem em cada categoria
 * e guarda esse total como weight na tabela feed_category_weights.
 */
async function recalcCategoryWeight(userId: string, category: string) {
  // Count likes in this category
  const likeResult = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(knowledgeLikes)
    .innerJoin(knowledgePosts, eq(knowledgeLikes.postId, knowledgePosts.id))
    .where(
      and(
        eq(knowledgeLikes.userId, userId),
        eq(knowledgePosts.category, category),
      ),
    );

  const saveResult = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(knowledgeSaves)
    .innerJoin(knowledgePosts, eq(knowledgeSaves.postId, knowledgePosts.id))
    .where(
      and(
        eq(knowledgeSaves.userId, userId),
        eq(knowledgePosts.category, category),
      ),
    );

  const totalWeight = (likeResult[0]?.count ?? 0) + (saveResult[0]?.count ?? 0);

  if (totalWeight === 0) {
    // Remove weight entry if user has no engagement in this category
    await db
      .delete(feedCategoryWeights)
      .where(
        and(
          eq(feedCategoryWeights.userId, userId),
          eq(feedCategoryWeights.category, category),
        ),
      );
    return;
  }

  await db
    .insert(feedCategoryWeights)
    .values({
      userId,
      category,
      weight: totalWeight,
    })
    .onConflictDoUpdate({
      target: [feedCategoryWeights.userId, feedCategoryWeights.category],
      set: { weight: totalWeight, updatedAt: new Date() },
    });
}

// ============================================================================
// LIKE / SAVE (with category weight tracking)
// ============================================================================

export const toggleLike = async (postId: string) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  // Get post category before mutating
  const post = await db.query.knowledgePosts.findFirst({
    where: eq(knowledgePosts.id, postId),
    columns: { id: true, category: true },
  });
  if (!post) return;

  const existingLike = await db.query.knowledgeLikes.findFirst({
    where: and(
      eq(knowledgeLikes.userId, userId),
      eq(knowledgeLikes.postId, postId),
    ),
  });

  if (existingLike) {
    await db
      .delete(knowledgeLikes)
      .where(
        and(
          eq(knowledgeLikes.userId, userId),
          eq(knowledgeLikes.postId, postId),
        ),
      );
  } else {
    await db.insert(knowledgeLikes).values({
      userId,
      postId,
    });
  }

  // Update category weight (fire-and-forget)
  await recalcCategoryWeight(userId, post.category);
};

export const toggleSave = async (postId: string) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  // Get post category before mutating
  const post = await db.query.knowledgePosts.findFirst({
    where: eq(knowledgePosts.id, postId),
    columns: { id: true, category: true },
  });
  if (!post) return;

  const existingSave = await db.query.knowledgeSaves.findFirst({
    where: and(
      eq(knowledgeSaves.userId, userId),
      eq(knowledgeSaves.postId, postId),
    ),
  });

  if (existingSave) {
    await db
      .delete(knowledgeSaves)
      .where(
        and(
          eq(knowledgeSaves.userId, userId),
          eq(knowledgeSaves.postId, postId),
        ),
      );
  } else {
    await db.insert(knowledgeSaves).values({
      userId,
      postId,
    });
  }

  // Update category weight (fire-and-forget)
  await recalcCategoryWeight(userId, post.category);
};

// ============================================================================
// GET FEED — ALGORITHM CASCADE
// ============================================================================

// Public type returned by the feed actions
export type FeedPostResult = {
  id: string;
  title: string;
  category: string;
  body: string;
  targetLanguage: string;
  cefrLevel: string;
  bgClass: string;
  originalSourceUrl: string | null;
  imageBase64: string | null;
  author: string;
  authorImg: string;
  authorId: string | null;
  creator: { userName: string; userImageSrc: string } | null;
  likes: { userId: string }[];
  saves: { userId: string }[];
  createdAt: Date;
};

const POSTS_PER_PAGE = 10;

/**
 * Busca posts para o feed usando o algoritmo de recomendação.
 *
 * Cascata de filtros:
 *  1. Língua alvo → match com activeCourse do user
 *  2. Nível CEFR → match com cefrLevel do user (ou fallback a B1)
 *  3. Não lido → exclui posts em user_read_history
 *  4. Pesos de categoria → categorias com mais likes/saves sobem
 *  5. RANDOM() → dentro do mesmo peso, ordem aleatória
 *
 * Paginação: cursor‑based (offset) para scroll infinito.
 */
const getCachedUser = cache(async (userId: string) => {
  return db.query.userProgress.findFirst({
    where: eq(userProgress.userId, userId),
    with: { activeCourse: true },
  });
});

const getCachedWeights = cache(async (userId: string) => {
  return db.query.feedCategoryWeights.findMany({
    where: eq(feedCategoryWeights.userId, userId),
    columns: { category: true, weight: true },
  });
});

const getCachedReadHistory = cache(async (userId: string) => {
  return db.query.userReadHistory.findMany({
    where: eq(userReadHistory.userId, userId),
    columns: { postId: true },
  });
});

export async function getFeedPosts(
  page: number = 0,
  includeRead: boolean = false,
): Promise<{ posts: FeedPostResult[]; hasMore: boolean }> {
  const { userId } = await auth();
  if (!userId) return { posts: [], hasMore: false };

  const offset = page * POSTS_PER_PAGE;

  // Parallelize independent DB queries
  const [user, weights, readHistory] = await Promise.all([
    getCachedUser(userId),
    getCachedWeights(userId),
    includeRead ? Promise.resolve([]) : getCachedReadHistory(userId),
  ]);

  if (!user) return { posts: [], hasMore: false };

  const languageCode = user?.activeCourse?.languageCode || "en";
  const userCefr: string =
    (user.cefrLevels as Record<string, string>)?.[user.activeLanguage] ?? "B1";

  const weightMap = new Map(weights.map((w) => [w.category, w.weight]));
  const orderByExpr = buildOrderByWithWeights(weightMap);

  const conditions: any[] = [
    eq(knowledgePosts.status, "APPROVED"),
    eq(knowledgePosts.targetLanguage, languageCode),
    eq(knowledgePosts.cefrLevel, userCefr),
  ];

  if (!includeRead && readHistory.length > 0) {
    const readIds = readHistory.map((r) => r.postId);
    conditions.push(notInArray(knowledgePosts.id, readIds));
  }

  const posts = await db.query.knowledgePosts.findMany({
    where: and(...conditions),
    with: {
      creator: {
        columns: { userName: true, userImageSrc: true },
      },
      likes: { columns: { userId: true } },
      saves: { columns: { userId: true } },
    },
    orderBy: orderByExpr,
    limit: POSTS_PER_PAGE + 1,
    offset,
  });

  const hasMore = posts.length > POSTS_PER_PAGE;
  const trimmed = hasMore ? posts.slice(0, POSTS_PER_PAGE) : posts;

  return {
    posts: trimmed as unknown as FeedPostResult[],
    hasMore,
  };
}

/**
 * Versão "includeRead=true" — busca posts que o user já leu.
 * Usado para "Rever posts antigos" no fim do feed.
 */
export async function getOldFeedPosts(
  page: number = 0,
): Promise<{ posts: FeedPostResult[]; hasMore: boolean }> {
  const { userId } = await auth();
  if (!userId) return { posts: [], hasMore: false };

  const [user, readHistory] = await Promise.all([
    getCachedUser(userId),
    getCachedReadHistory(userId),
  ]);
  if (!user) return { posts: [], hasMore: false };

  const languageCode = user?.activeCourse?.languageCode || "en";
  const userCefr: string =
    (user.cefrLevels as Record<string, string>)?.[user.activeLanguage] ?? "B1";

  const readIds = readHistory.map((r) => r.postId);
  if (readIds.length === 0) return { posts: [], hasMore: false };

  const offset = page * POSTS_PER_PAGE;

  const posts = await db.query.knowledgePosts.findMany({
    where: and(
      eq(knowledgePosts.status, "APPROVED"),
      eq(knowledgePosts.targetLanguage, languageCode),
      eq(knowledgePosts.cefrLevel, userCefr),
      inArray(knowledgePosts.id, readIds),
    ),
    with: {
      creator: {
        columns: { userName: true, userImageSrc: true },
      },
      likes: { columns: { userId: true } },
      saves: { columns: { userId: true } },
    },
    orderBy: sql`RANDOM()`,
    limit: POSTS_PER_PAGE + 1,
    offset,
  });

  const hasMore = posts.length > POSTS_PER_PAGE;
  const trimmed = hasMore ? posts.slice(0, POSTS_PER_PAGE) : posts;

  return {
    posts: trimmed as unknown as FeedPostResult[],
    hasMore,
  };
}

/**
 * Constrói uma expressão ORDER BY que coloca categorias com weight alto primeiro,
 * e aleatoriza dentro do mesmo weight.
 *
 * Exemplo gerado:
 *   CASE category WHEN 'SCIENCE' THEN 15 WHEN 'HISTORY' THEN 10 ELSE 0 END DESC,
 *   RANDOM()
 */
function buildOrderByWithWeights(weightMap: Map<string, number>): any[] {
  if (weightMap.size === 0) {
    return [sql`RANDOM()`];
  }

  const caseExpr = sql`CASE ${knowledgePosts.category} ${sql.join(
    Array.from(weightMap.entries()).map(
      ([cat, w]) => sql`WHEN ${cat} THEN ${w}`,
    ),
    sql` `,
  )} ELSE 0 END DESC`;

  return [caseExpr, sql`RANDOM()`];
}

// ============================================================================
// SHARING
// ============================================================================

export const getShareableContacts = async () => {
  const { userId } = await auth();
  if (!userId) return [];

  const followingRows = await db.query.follows.findMany({
    where: eq(follows.followerId, userId),
  });
  const followingIds = followingRows.map((f) => f.followingId);

  const followerRows = await db.query.follows.findMany({
    where: eq(follows.followingId, userId),
  });
  const followerIds = followerRows.map((f) => f.followerId);

  const mutualIds = followingIds.filter((id) => followerIds.includes(id));
  if (mutualIds.length === 0) return [];

  const friendsData = await db.query.userProgress.findMany({
    where: (users, { inArray }) => inArray(users.userId, mutualIds),
  });

  return friendsData;
};

export const sharePostToChat = async (friendId: string, postId: string) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const convId = await createConversation([friendId]);
  await sendMessage(convId, `[SHARED_POST:${postId}]`);

  return { success: true };
};

// ============================================================================
// READ TRACKING
// ============================================================================

export const markPostAsRead = async (postId: string) => {
  const { userId } = await auth();
  if (!userId) return { success: false };

  try {
    await db
      .insert(userReadHistory)
      .values({ userId, postId })
      .onConflictDoNothing();
    return { success: true };
  } catch (error) {
    console.error("Error marking post as read:", error);
    return { success: false };
  }
};

// ============================================================================
// SAVED POSTS
// ============================================================================

export const getSavedPosts = async () => {
  const { userId } = await auth();
  if (!userId) return [];

  const saves = await db.query.knowledgeSaves.findMany({
    where: eq(knowledgeSaves.userId, userId),
    with: {
      post: {
        with: {
          creator: true,
        },
      },
    },
    orderBy: desc(knowledgeSaves.savedAt),
  });

  return saves.map((save) => ({
    ...save.post,
    savedAt: save.savedAt,
  }));
};
