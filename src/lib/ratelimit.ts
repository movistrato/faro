import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

let missingRedisReported = false;

const unconfiguredLimit = {
  limit: async () => {
    if (process.env.NODE_ENV === "production") {
      if (!missingRedisReported) {
        console.error(
          "Upstash Redis is not configured; rate-limited actions are being denied.",
        );
        missingRedisReported = true;
      }

      return { success: false, remaining: 0, reset: Date.now() + 60_000 };
    }

    return { success: true, remaining: 999, reset: 0 };
  },
};

export const aiRateLimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "1 m"),
      analytics: true,
      prefix: "@upstash/ratelimit/ai",
    })
  : unconfiguredLimit;

export const gameplayRateLimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(30, "10 s"),
      analytics: true,
      prefix: "@upstash/ratelimit/gameplay",
    })
  : unconfiguredLimit;

export const aiTutorRateLimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, "10 m"),
      analytics: true,
      prefix: "@upstash/ratelimit/ai-tutor",
    })
  : unconfiguredLimit;

export const emailRateLimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "1 h"),
      analytics: true,
      prefix: "@upstash/ratelimit/email",
    })
  : unconfiguredLimit;
