import { Redis } from "@upstash/redis";

export const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

// যেকোনো ডাটা ক্যাশ করার ১-লাইনের হেল্পার (ডিফল্ট ৬০ সেকেন্ড)
export async function getCached(key, fetcher, ttl = 60) {
  if (!redis) return fetcher();
  try {
    const cached = await redis.get(key);
    if (cached) return cached;
    const fresh = await fetcher();
    await redis.set(key, fresh, { ex: ttl });
    return fresh;
  } catch {
    return fetcher();
  }
}
