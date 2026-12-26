import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { upstashLimit } = vi.hoisted(() => ({
  upstashLimit: vi.fn(),
}));

vi.mock("@upstash/redis", () => ({
  Redis: class Redis {},
}));

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class Ratelimit {
    static slidingWindow() {
      return {};
    }

    limit(...args: unknown[]) {
      return upstashLimit(...args);
    }
  },
}));

describe("rate limit configuration", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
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

  it("uses Upstash when production credentials are configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "redis-token");
    upstashLimit.mockResolvedValue({
      success: true,
      remaining: 4,
      reset: 1_900_000_000_000,
    });

    const { aiRateLimit } = await import("@/lib/ratelimit");

    await expect(aiRateLimit.limit("user")).resolves.toMatchObject({
      success: true,
      remaining: 4,
    });
    expect(upstashLimit).toHaveBeenCalledWith("user");
  });
});
