import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("rate limit configuration", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ["no credentials", "", ""],
    ["missing token", "https://redis.example", ""],
    ["missing URL", "", "redis-token"],
  ])("blocks requests when Redis has %s", async (_description, url, token) => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", url);
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", token);

    const { aiRateLimit, aiTutorRateLimit, emailRateLimit, gameplayRateLimit } =
      await import("@/lib/ratelimit");

    await expect(aiRateLimit.limit("user")).resolves.toMatchObject({
      success: false,
    });
    await expect(aiTutorRateLimit.limit("user")).resolves.toMatchObject({
      success: false,
    });
    await expect(emailRateLimit.limit("user")).resolves.toMatchObject({
      success: false,
    });
    await expect(gameplayRateLimit.limit("user")).resolves.toMatchObject({
      success: false,
    });
  });

  it("allows local development when Redis is not configured", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");

    const { gameplayRateLimit } = await import("@/lib/ratelimit");

    await expect(gameplayRateLimit.limit("user")).resolves.toMatchObject({
      success: true,
    });
  });
});
