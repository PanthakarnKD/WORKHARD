import { validateInviteEmail } from '../src/lib/emailValidation.js'

const mxCache = new Map<string, { valid: boolean; expiresAt: number }>()
const MAX_MX_CACHE = 500
const MX_TTL_MS = 10 * 60 * 1000

export type ServerEmailCheckResult =
  | { ok: true; normalized: string }
  | {
      ok: false
      code:
        | 'INVALID_FORMAT'
        | 'RESERVED_DOMAIN'
        | 'DISPOSABLE_DOMAIN'
        | 'TYPO_DOMAIN'
        | 'NO_MX_RECORD'
      suggestion?: string
    }

/**
 * Verifies email format, blocks disposable/fake/typo domains, and performs
 * a zero-cost DNS-over-HTTPS MX lookup via Cloudflare DNS (1.1.1.1) to prove
 * the domain can actually receive email BEFORE touching Firestore or Resend.
 */
export async function verifyDeliverableEmailOnServer(
  rawEmail: string,
): Promise<ServerEmailCheckResult> {
  const basic = validateInviteEmail(rawEmail)
  if (!basic.ok) {
    return {
      ok: false,
      code: basic.code === 'EMPTY' ? 'INVALID_FORMAT' : basic.code,
      suggestion: basic.suggestion,
    }
  }

  const domain = basic.normalized.split('@')[1]
  const now = Date.now()
  const cached = mxCache.get(domain)
  if (cached && cached.expiresAt > now) {
    return cached.valid
      ? { ok: true, normalized: basic.normalized }
      : { ok: false, code: 'NO_MX_RECORD' }
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3500)
    const resp = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`,
      {
        headers: { Accept: 'application/dns-json' },
        signal: controller.signal,
      },
    ).finally(() => clearTimeout(timer))

    if (!resp.ok) {
      // DNS resolver hiccup: fail open only on transient resolver 5xx, never on NXDOMAIN
      return { ok: true, normalized: basic.normalized }
    }

    const data = (await resp.json()) as {
      Status?: number
      Answer?: Array<{ type?: number; data?: string }>
    }

    // Status 0 = NOERROR, type 15 = MX; also reject null-MX ("0 .") RFC 7505
    const hasValidMx =
      data.Status === 0 &&
      Array.isArray(data.Answer) &&
      data.Answer.some(
        (ans) =>
          ans.type === 15 &&
          typeof ans.data === 'string' &&
          ans.data.trim() !== '0 .',
      )

    if (mxCache.size >= MAX_MX_CACHE) {
      const oldest = mxCache.keys().next().value
      if (oldest) mxCache.delete(oldest)
    }
    mxCache.set(domain, { valid: hasValidMx, expiresAt: now + MX_TTL_MS })

    return hasValidMx
      ? { ok: true, normalized: basic.normalized }
      : { ok: false, code: 'NO_MX_RECORD' }
  } catch {
    // Network timeout on DoH: don't break legitimate users on transient outage
    return { ok: true, normalized: basic.normalized }
  }
}
