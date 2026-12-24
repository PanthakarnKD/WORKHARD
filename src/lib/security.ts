/**
 * Client-side Anti-Spam Rate Limiter & Input Sanitization utilities.
 * Works alongside server-enforced Firestore Security Rules and Vercel/Cloudflare WAF.
 */

type Bucket = {
  timestamps: number[]
}

const buckets = new Map<string, Bucket>()

export type RateLimitResult =
  | { allowed: true; remaining: number; retryAfterSec: 0 }
  | { allowed: false; remaining: 0; retryAfterSec: number }

/**
 * Sliding-window rate limiter keyed by action name (e.g. 'auth:login', 'friend:invite').
 */
export function checkActionRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  const bucket = buckets.get(key) ?? { timestamps: [] }
  const cutoff = now - windowMs
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff)

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    buckets.set(key, bucket)
    return { allowed: false, remaining: 0, retryAfterSec }
  }

  bucket.timestamps.push(now)
  buckets.set(key, bucket)
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.timestamps.length),
    retryAfterSec: 0,
  }
}

export function resetRateLimits() {
  buckets.clear()
}

/**
 * Strips invisible control characters, zero-width spoofing chars, and bounds length.
 */
export function sanitizePlainText(raw: string, maxLength = 200): string {
  let out = ''
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i)
    // Skip C0 control chars except \n and \t, and skip zero-width spoofing chars
    if (
      (code < 32 && code !== 10 && code !== 9) ||
      code === 127 ||
      code === 0x200b ||
      code === 0x200c ||
      code === 0x200d ||
      code === 0xfeff
    ) {
      continue
    }
    out += raw[i]
  }
  return out.trim().slice(0, maxLength)
}

export function sanitizeEmailInput(raw: string): string {
  return sanitizePlainText(raw, 160).toLowerCase()
}
