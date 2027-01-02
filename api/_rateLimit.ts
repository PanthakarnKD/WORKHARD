import { getGoogleAccessToken } from './_firebaseAdmin.js'

type BurstBucket = {
  hits: number[]
  windowMs: number
  expiresAt: number
}

const burstStore = new Map<string, BurstBucket>()
const MAX_BURST_KEYS = 2000

/**
 * Layer 1: Zero-cost per-isolate sliding-window burst limiter.
 * Tracks per-bucket `windowMs` & `expiresAt` so short-window endpoints never evict long-window buckets,
 * and enforces strict LRU eviction when full.
 */
export function checkBurstLimit(
  key: string,
  maxHits: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()
  if (burstStore.size >= MAX_BURST_KEYS) {
    for (const [k, v] of burstStore) {
      if (v.expiresAt <= now) {
        burstStore.delete(k)
      }
    }
    // LRU fallback if still at capacity
    while (burstStore.size >= MAX_BURST_KEYS) {
      const oldestKey = burstStore.keys().next().value
      if (!oldestKey) break
      burstStore.delete(oldestKey)
    }
  }

  const existing = burstStore.get(key)
  const bucket: BurstBucket = existing
    ? {
        hits: existing.hits.filter((ts) => now - ts < windowMs),
        windowMs,
        expiresAt: now + windowMs,
      }
    : { hits: [], windowMs, expiresAt: now + windowMs }

  // Refresh insertion order for LRU behavior
  burstStore.delete(key)

  if (bucket.hits.length >= maxHits) {
    const oldest = bucket.hits[0] ?? now
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    burstStore.set(key, bucket)
    return { allowed: false, retryAfterSec }
  }

  bucket.hits.push(now)
  bucket.expiresAt = now + windowMs
  burstStore.set(key, bucket)
  return { allowed: true, retryAfterSec: 0 }
}

type FsVal =
  | { stringValue: string }
  | { integerValue: string }
  | { arrayValue: { values?: Array<{ stringValue: string }> } }

function readInt(fields: Record<string, FsVal> | undefined, key: string): number {
  const v = fields?.[key]
  if (v && 'integerValue' in v) {
    const n = Number(v.integerValue)
    return Number.isFinite(n) ? n : 0
  }
  return 0
}

function readStrList(fields: Record<string, FsVal> | undefined, key: string): string[] {
  const v = fields?.[key]
  if (!v || !('arrayValue' in v) || !Array.isArray(v.arrayValue.values)) {
    return []
  }
  return v.arrayValue.values
    .map((x) => x.stringValue)
    .filter((s): s is string => typeof s === 'string')
}

export type DurableQuotaResult = {
  allowed: boolean
  retryAfterSec: number
  reason?: 'COOLDOWN' | 'HOUR_LIMIT' | 'DAY_LIMIT' | 'DUPLICATE_KEY' | 'STORE_ERROR'
}

/**
 * Layer 2: Atomic transactional cross-POP per-user rate limit & deduplication backed by
 * `workhard_rate_limits/{uid}__{bucket}` (server Admin SDK only).
 * Uses Cloud Firestore read-write transactions to eliminate TOCTOU race conditions,
 * and supports `failClosed` for high-cost endpoints (Resend email / Stripe QR).
 */
export async function checkDurableQuota(input: {
  uid: string
  bucket:
    | 'invite_email'
    | 'invite_recipient'
    | 'invite_verify'
    | 'payment_support'
    | 'promptpay_create'
  maxPerHour: number
  maxPerDay: number
  minIntervalSec: number
  dedupeKey?: string
  failClosed?: boolean
}): Promise<DurableQuotaResult> {
  try {
    const { token, projectId } = await getGoogleAccessToken()
    const dbBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`
    const docRoot = `projects/${projectId}/databases/(default)/documents`
    const safeUid = input.uid.replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 128)
    const docId = `${safeUid}__${input.bucket}`
    const relPath = `workhard_rate_limits/${encodeURIComponent(docId)}`
    const fullDocName = `${docRoot}/workhard_rate_limits/${docId}`
    const authHeaders = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    }

    const hourMs = 60 * 60 * 1000
    const dayMs = 24 * 60 * 60 * 1000
    const MAX_ATTEMPTS = 3

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const beginResp = await fetch(`${dbBase}:beginTransaction`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ options: { readWrite: {} } }),
      })
      if (!beginResp.ok) {
        throw new Error(`beginTransaction failed (${beginResp.status})`)
      }
      const { transaction } = (await beginResp.json()) as { transaction: string }

      const rollback = async () => {
        await fetch(`${dbBase}:rollback`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ transaction }),
        }).catch(() => {})
      }

      try {
        const getResp = await fetch(
          `${dbBase}/${relPath}?transaction=${encodeURIComponent(transaction)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        )
        if (!getResp.ok && getResp.status !== 404) {
          throw new Error(`rate-limit read failed (${getResp.status})`)
        }

        const now = Date.now()
        let lastAtMs = 0
        let hourStart = now
        let hourCount = 0
        let dayStart = now
        let dayCount = 0
        let recentKeys: string[] = []

        if (getResp.ok) {
          const json = (await getResp.json()) as {
            fields?: Record<string, FsVal>
          }
          lastAtMs = readInt(json.fields, 'lastAtMs')
          hourStart = readInt(json.fields, 'hourStart') || now
          hourCount = readInt(json.fields, 'hourCount')
          dayStart = readInt(json.fields, 'dayStart') || now
          dayCount = readInt(json.fields, 'dayCount')
          recentKeys = readStrList(json.fields, 'recentKeys')
        }

        if (now - hourStart >= hourMs) {
          hourStart = now
          hourCount = 0
        }
        if (now - dayStart >= dayMs) {
          dayStart = now
          dayCount = 0
        }

        const cleanDedupe = input.dedupeKey?.trim()
        if (cleanDedupe && recentKeys.includes(cleanDedupe)) {
          await rollback()
          return {
            allowed: false,
            retryAfterSec: 3600,
            reason: 'DUPLICATE_KEY',
          }
        }

        const elapsedSec = (now - lastAtMs) / 1000
        if (lastAtMs > 0 && elapsedSec < input.minIntervalSec) {
          await rollback()
          return {
            allowed: false,
            retryAfterSec: Math.max(
              1,
              Math.ceil(input.minIntervalSec - elapsedSec),
            ),
            reason: 'COOLDOWN',
          }
        }

        if (hourCount >= input.maxPerHour) {
          await rollback()
          return {
            allowed: false,
            retryAfterSec: Math.max(
              1,
              Math.ceil((hourStart + hourMs - now) / 1000),
            ),
            reason: 'HOUR_LIMIT',
          }
        }
        if (dayCount >= input.maxPerDay) {
          await rollback()
          return {
            allowed: false,
            retryAfterSec: Math.max(
              1,
              Math.ceil((dayStart + dayMs - now) / 1000),
            ),
            reason: 'DAY_LIMIT',
          }
        }

        const nextKeys = cleanDedupe
          ? [...recentKeys.slice(-24), cleanDedupe]
          : recentKeys.slice(-25)

        const fields: Record<string, FsVal> = {
          uid: { stringValue: safeUid },
          bucket: { stringValue: input.bucket },
          lastAtMs: { integerValue: String(now) },
          hourStart: { integerValue: String(hourStart) },
          hourCount: { integerValue: String(hourCount + 1) },
          dayStart: { integerValue: String(dayStart) },
          dayCount: { integerValue: String(dayCount + 1) },
          recentKeys: {
            arrayValue: {
              values: nextKeys.map((k) => ({ stringValue: k })),
            },
          },
        }

        const commitResp = await fetch(`${dbBase}:commit`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            transaction,
            writes: [{ update: { name: fullDocName, fields } }],
          }),
        })

        if (commitResp.ok) {
          return { allowed: true, retryAfterSec: 0 }
        }

        const errText = await commitResp.text().catch(() => '')
        if (errText.includes('ABORTED') && attempt < MAX_ATTEMPTS) {
          await new Promise((r) => setTimeout(r, 60 * attempt))
          continue
        }
        throw new Error(`rate-limit commit failed (${commitResp.status})`)
      } catch (innerErr) {
        await rollback()
        throw innerErr
      }
    }

    throw new Error('rate-limit contention exhausted')
  } catch {
    if (input.failClosed) {
      return {
        allowed: false,
        retryAfterSec: 15,
        reason: 'STORE_ERROR',
      }
    }
    return { allowed: true, retryAfterSec: 0 }
  }
}
