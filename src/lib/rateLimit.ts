// Simple in-memory rate limiter. For a single Vercel/Node instance this caps
// abuse and cost. For multi-instance production, back this with Redis/Upstash.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= max) return false;
  b.count++;
  return true;
}

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;
export const ONE_MINUTE_MS = 60 * 1000;
