import Stripe from 'stripe'
import { STORE_CATALOG } from '../api/_catalog'
import {
  fulfillPromptPayOrder,
  revokeRefundedPromptPayOrder,
} from '../api/_fulfill'
import { createPaymentSupportTicket } from '../api/_paymentSupport'
import { verifyDeliverableEmailOnServer } from '../api/_emailGuard'
import { checkBurstLimit, checkDurableQuota } from '../api/_rateLimit'
import {
  claimDailyLoginOnServer,
  claimProjectCompletionRewardOnServer,
  createRoomOnServer,
  createRoomProjectOnServer,
  deleteAccountCascadeOnServer,
  getUserAccountStateOnServer,
  purgeExpiredSoftDeletedRoomsOnServer,
  setUserBlockedOnServer,
  sweepExpiredGoldUsersOnServer,
  syncAdminCustomClaimOnServer,
  upgradeRoomOnServer,
  verifyAndClaimInviteEmailOnServer,
} from '../api/_serverActions'
import { purchaseWardrobeItemOnServer } from '../api/_wardrobeBuy'

const ADMIN_UID = 'mgAKByjIySNJNdk6qfOJVuzDPpd2'
const MAX_JSON_BODY_BYTES = 64 * 1024
const MAX_WEBHOOK_BODY_BYTES = 256 * 1024

export interface Env {
  ASSETS: {
    fetch: (request: Request | string) => Promise<Response>
  }
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
  FIREBASE_SERVICE_ACCOUNT_JSON?: string
  VITE_FIREBASE_API_KEY?: string
  RESEND_API_KEY?: string
  INVITE_FROM_EMAIL?: string
  APP_URL?: string
}

function json(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  })
}

function tooManyRequests(retryAfterSec: number, message: string): Response {
  return json(
    {
      code: 'RATE_LIMITED',
      error: message,
      retryAfterSec,
    },
    429,
    { 'Retry-After': String(Math.max(1, retryAfterSec)) },
  )
}

function getClientIp(request: Request): string {
  return request.headers.get('cf-connecting-ip') || 'unknown'
}

function sanitizeHeaderValue(value: string): string {
  return Array.from(value)
    .map((ch) => {
      const code = ch.charCodeAt(0)
      return code < 32 || code === 127 ? ' ' : ch
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

async function readBoundedText(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false }> {
  const cl = Number(request.headers.get('content-length') || '0')
  if (Number.isFinite(cl) && cl > maxBytes) {
    return { ok: false }
  }
  const text = await request.text()
  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    return { ok: false }
  }
  return { ok: true, text }
}

async function readBoundedJson(
  request: Request,
): Promise<
  { ok: true; body: Record<string, unknown> } | { ok: false; status: number }
> {
  const raw = await readBoundedText(request, MAX_JSON_BODY_BYTES)
  if (!raw.ok) return { ok: false, status: 413 }
  if (!raw.text.trim()) return { ok: true, body: {} }
  try {
    const parsed = JSON.parse(raw.text) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { ok: true, body: parsed as Record<string, unknown> }
    }
    return { ok: true, body: {} }
  } catch {
    return { ok: false, status: 400 }
  }
}

function decodeJwtAuthTime(token: string): number | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const payload = JSON.parse(atob(padded)) as { auth_time?: unknown }
    return typeof payload.auth_time === 'number' ? payload.auth_time : null
  } catch {
    return null
  }
}

function syncEnvToProcess(env: Env) {
  if (typeof process !== 'undefined' && process.env) {
    if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON = env.FIREBASE_SERVICE_ACCOUNT_JSON
    }
    if (env.VITE_FIREBASE_API_KEY) {
      process.env.VITE_FIREBASE_API_KEY = env.VITE_FIREBASE_API_KEY
    }
  }
}

type VerifiedUser =
  | { ok: true; uid: string; email: string; goldCoins: number }
  | { ok: false; status: 401 | 403; error: string }

/**
 * Verifies Firebase ID token via Identity Toolkit, checks token revocation (`validSince`),
 * AND enforces Firestore `workhard_users/{uid}.blocked` on ALL authenticated endpoints.
 */
async function requireActiveUser(
  request: Request,
  env: Env,
): Promise<VerifiedUser> {
  const header = request.headers.get('authorization') || ''
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  if (!match) {
    return { ok: false, status: 401, error: 'Unauthorized: bearer token required.' }
  }
  const idToken = match[1]
  const cleanKey = env.VITE_FIREBASE_API_KEY?.trim()
  if (!cleanKey) {
    return { ok: false, status: 401, error: 'Unauthorized' }
  }

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cleanKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    )
    if (!resp.ok) {
      return { ok: false, status: 401, error: 'Unauthorized' }
    }
    const data = (await resp.json()) as {
      users?: Array<{
        localId?: string
        email?: string
        emailVerified?: boolean
        disabled?: boolean
        validSince?: string
      }>
    }
    const u = data.users?.[0]
    if (!u?.localId || !u.email || !u.emailVerified || u.disabled) {
      return { ok: false, status: 401, error: 'Unauthorized: verified active session required.' }
    }
    // Enforce refresh-token revocation immediately
    const validSinceSec = u.validSince ? Number(u.validSince) : 0
    const authTimeSec = decodeJwtAuthTime(idToken)
    if (
      Number.isFinite(validSinceSec) &&
      validSinceSec > 0 &&
      authTimeSec !== null &&
      authTimeSec < validSinceSec
    ) {
      return { ok: false, status: 401, error: 'Session revoked. Please sign in again.' }
    }

    let goldCoins = 0
    if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      syncEnvToProcess(env)
      const state = await getUserAccountStateOnServer(u.localId)
      if (state.blocked) {
        return { ok: false, status: 403, error: 'Account is suspended.' }
      }
      goldCoins = state.goldCoins
    }

    return {
      ok: true,
      uid: u.localId,
      email: u.email.trim().toLowerCase(),
      goldCoins,
    }
  } catch {
    return { ok: false, status: 401, error: 'Unauthorized' }
  }
}

function resolveCanonicalAppUrl(env: Env): string {
  const configured = env.APP_URL?.trim().replace(/\/+$/, '')
  if (configured && configured.startsWith('https://')) {
    return configured
  }
  return 'https://workhard.pasework.workers.dev'
}

async function handlePromptPayCreate(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const secretKey = env.STRIPE_SECRET_KEY?.trim()
  if (!secretKey || !env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return json(
      {
        code: 'PAYMENT_NOT_CONFIGURED',
        error: 'PromptPay gateway is not configured on the server yet.',
      },
      503,
    )
  }

  const auth = await requireActiveUser(request, env)
  if (!auth.ok) {
    return json({ error: auth.error }, auth.status)
  }

  const ipBurst = checkBurstLimit(
    `pp-create:ip:${getClientIp(request)}`,
    15,
    10 * 60 * 1000,
  )
  if (!ipBurst.allowed) {
    return tooManyRequests(
      ipBurst.retryAfterSec,
      'Too many payment requests from this network. Please wait a moment.',
    )
  }
  const uidBurst = checkBurstLimit(`pp-create:uid:${auth.uid}`, 8, 10 * 60 * 1000)
  if (!uidBurst.allowed) {
    return tooManyRequests(
      uidBurst.retryAfterSec,
      'You are creating QR codes too quickly. Please wait before trying again.',
    )
  }

  syncEnvToProcess(env)
  const ppQuota = await checkDurableQuota({
    uid: auth.uid,
    bucket: 'promptpay_create',
    maxPerHour: 12,
    maxPerDay: 40,
    minIntervalSec: 4,
    failClosed: true,
  })
  if (!ppQuota.allowed) {
    return tooManyRequests(
      ppQuota.retryAfterSec,
      'Payment QR limit reached temporarily. Please try again shortly.',
    )
  }

  const parsed = await readBoundedJson(request)
  if (!parsed.ok) {
    return json({ error: 'Invalid request payload.' }, parsed.status)
  }

  const productId =
    typeof parsed.body.productId === 'string' ? parsed.body.productId : ''
  const product = Object.prototype.hasOwnProperty.call(STORE_CATALOG, productId)
    ? STORE_CATALOG[productId]
    : undefined
  if (!product) {
    return json({ error: 'Invalid productId.' }, 400)
  }

  // Prevent silent Gold truncation at the 1,000,000 Gold cap
  if (product.kind === 'gold' && auth.goldCoins + product.gold > 1_000_000) {
    return json(
      { error: 'Gold balance cap (1,000,000 Gold) would be exceeded by this purchase.' },
      400,
    )
  }

  try {
    const appUrl = resolveCanonicalAppUrl(env)
    const stripe = new Stripe(secretKey)
    const intent = await stripe.paymentIntents.create({
      amount: product.priceThb * 100, // THB satang
      currency: 'thb',
      allowed_payment_method_types: ['promptpay'],
      confirm: true,
      return_url: `${appUrl}/dashboard`,
      payment_method_data: {
        type: 'promptpay',
        billing_details: {
          email: auth.email,
        },
      },
      description: `WORKHARD — ${product.labelEn}`,
      metadata: {
        uid: auth.uid,
        email: auth.email,
        productId: product.id,
        priceThb: String(product.priceThb),
      },
    })

    const qr = intent.next_action?.promptpay_display_qr_code
    if (!qr) {
      return json(
        {
          error:
            'Unable to generate PromptPay QR code right now. Please try again later.',
        },
        502,
      )
    }

    return json({
      paymentIntentId: intent.id,
      amountThb: product.priceThb,
      productId: product.id,
      qrImagePng: qr.image_url_png || null,
      qrImageSvg: qr.image_url_svg || null,
      hostedUrl: qr.hosted_instructions_url || null,
      expiresAt: Date.now() + 15 * 60 * 1000,
    })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to create PromptPay QR'
    console.error('[promptpay-create]', message)
    return json(
      { error: 'Unable to create PromptPay QR right now. Please try again.' },
      500,
    )
  }
}

async function handlePromptPayStatus(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const secretKey = env.STRIPE_SECRET_KEY?.trim()
  if (!secretKey || !env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return json({ code: 'PAYMENT_NOT_CONFIGURED' }, 503)
  }

  const auth = await requireActiveUser(request, env)
  if (!auth.ok) {
    return json({ error: auth.error }, auth.status)
  }

  const statusBurst = checkBurstLimit(`pp-status:uid:${auth.uid}`, 60, 60 * 1000)
  if (!statusBurst.allowed) {
    return tooManyRequests(statusBurst.retryAfterSec, 'Too many status checks.')
  }

  const id = (new URL(request.url).searchParams.get('id') || '').trim()
  if (!/^pi_[A-Za-z0-9_]+$/.test(id)) {
    return json({ error: 'Invalid paymentIntentId' }, 400)
  }

  try {
    syncEnvToProcess(env)
    const stripe = new Stripe(secretKey)
    const intent = await stripe.paymentIntents.retrieve(id)
    if (intent.metadata?.uid !== auth.uid) {
      return json({ error: 'Forbidden' }, 403)
    }

    if (intent.status === 'succeeded') {
      const productId = intent.metadata?.productId || ''
      const amountThb = Math.round(intent.amount_received / 100)
      const fulfilled = await fulfillPromptPayOrder({
        paymentIntentId: intent.id,
        uid: auth.uid,
        email: auth.email,
        productId,
        amountThb,
        currency: intent.currency,
        amountReceivedSatang: intent.amount_received,
      })
      return json({
        status: 'succeeded',
        fulfilled: true,
        goldCoins: fulfilled.goldCoins,
        goldExpiresAt: fulfilled.goldExpiresAt ?? null,
      })
    }

    if (intent.status === 'canceled') {
      return json({ status: 'canceled', fulfilled: false })
    }

    return json({ status: 'pending', fulfilled: false })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to verify payment status'
    console.error('[promptpay-status]', message)
    return json({ error: 'Unable to verify payment status right now.' }, 500)
  }
}

async function handlePromptPayWebhook(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const secretKey = env.STRIPE_SECRET_KEY?.trim()
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim()
  if (!secretKey || !webhookSecret || !env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return json({ error: 'Webhook not configured' }, 503)
  }

  const webhookBurst = checkBurstLimit(
    `pp-webhook:ip:${getClientIp(request)}`,
    120,
    60 * 1000,
  )
  if (!webhookBurst.allowed) {
    return tooManyRequests(webhookBurst.retryAfterSec, 'Too many webhook requests.')
  }

  const sig = request.headers.get('stripe-signature')
  if (!sig) {
    return json({ error: 'Missing stripe-signature header' }, 400)
  }

  const rawBodyRes = await readBoundedText(request, MAX_WEBHOOK_BODY_BYTES)
  if (!rawBodyRes.ok) {
    return json({ error: 'Payload too large' }, 413)
  }

  let event: Stripe.Event
  try {
    const stripe = new Stripe(secretKey)
    event = await stripe.webhooks.constructEventAsync(
      rawBodyRes.text,
      sig,
      webhookSecret,
    )
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Webhook signature verification failed'
    console.error('[promptpay-webhook:sig]', message)
    return json({ error: 'Invalid webhook signature' }, 400)
  }

  try {
    syncEnvToProcess(env)
    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as Stripe.PaymentIntent
      const uid = intent.metadata?.uid
      const email = intent.metadata?.email || ''
      const productId = intent.metadata?.productId
      if (uid && productId && intent.status === 'succeeded') {
        await fulfillPromptPayOrder({
          paymentIntentId: intent.id,
          uid,
          email,
          productId,
          amountThb: Math.round(intent.amount_received / 100),
          currency: intent.currency,
          amountReceivedSatang: intent.amount_received,
        })
      }
    } else if (event.type === 'charge.refunded') {
      const charge = event.data.object as Stripe.Charge
      const piId =
        typeof charge.payment_intent === 'string'
          ? charge.payment_intent
          : charge.payment_intent?.id
      if (piId && charge.refunded) {
        await revokeRefundedPromptPayOrder({
          paymentIntentId: piId,
          reason: 'refunded',
        })
      }
    } else if (event.type === 'charge.dispute.created') {
      const dispute = event.data.object as Stripe.Dispute
      const piId =
        typeof dispute.payment_intent === 'string'
          ? dispute.payment_intent
          : dispute.payment_intent?.id
      if (piId) {
        await revokeRefundedPromptPayOrder({
          paymentIntentId: piId,
          reason: 'disputed',
        })
      }
    }

    return json({ received: true })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Webhook fulfillment failed'
    console.error('[promptpay-webhook:fulfill]', message)
    return json({ error: 'Fulfillment failed' }, 500)
  }
}

async function handleSendInviteEmail(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return json({ error: 'Invite service not configured' }, 503)
  }

  const auth = await requireActiveUser(request, env)
  if (!auth.ok) {
    return json({ error: auth.error }, auth.status)
  }

  const ipBurst = checkBurstLimit(
    `invite:ip:${getClientIp(request)}`,
    12,
    10 * 60 * 1000,
  )
  if (!ipBurst.allowed) {
    return tooManyRequests(
      ipBurst.retryAfterSec,
      'ส่งอีเมลเชิญถี่เกินไปจากเครือข่ายนี้ กรุณารอสักครู่',
    )
  }

  const invBurst = checkBurstLimit(`invite:uid:${auth.uid}`, 6, 10 * 60 * 1000)
  if (!invBurst.allowed) {
    return tooManyRequests(
      invBurst.retryAfterSec,
      'ส่งอีเมลเชิญถี่เกินไป กรุณารอสักครู่แล้วลองใหม่',
    )
  }

  const parsed = await readBoundedJson(request)
  if (!parsed.ok) {
    return json({ error: 'Invalid invite payload' }, parsed.status)
  }

  const inviteId =
    typeof parsed.body.inviteId === 'string' ? parsed.body.inviteId.trim() : ''
  if (!inviteId || inviteId.length > 220) {
    return json({ error: 'Missing or invalid inviteId' }, 400)
  }

  syncEnvToProcess(env)
  const quota = await checkDurableQuota({
    uid: auth.uid,
    bucket: 'invite_email',
    maxPerHour: 10,
    maxPerDay: 25,
    minIntervalSec: 10,
    failClosed: true,
  })
  if (!quota.allowed) {
    return tooManyRequests(
      quota.retryAfterSec,
      'ครบโควต้าส่งอีเมลเชิญชั่วคราวแล้ว กรุณาลองใหม่ภายหลังหรือคัดลอกลิงก์เชิญแทน',
    )
  }

  // Strictly verify the invite exists in Firestore and belongs to the authenticated sender
  const verified = await verifyAndClaimInviteEmailOnServer({
    callerUid: auth.uid,
    inviteId,
  })
  if (!verified.ok) {
    const status =
      verified.code === 'FORBIDDEN'
        ? 403
        : verified.code === 'ALREADY_SENT'
          ? 429
          : 400
    return json({ error: `Invite verification failed: ${verified.code}` }, status)
  }

  // Double-check recipient domain still passes anti-spam & MX verification before spending Resend quota
  const emailCheck = await verifyDeliverableEmailOnServer(verified.toEmail)
  if (!emailCheck.ok) {
    return json(
      {
        code: emailCheck.code,
        error: 'Recipient email domain is invalid or cannot receive email.',
      },
      400,
    )
  }

  // Per-recipient throttle to prevent targeting one victim across multiple sender accounts
  const recipientQuota = await checkDurableQuota({
    uid: verified.toEmail,
    bucket: 'invite_recipient',
    maxPerHour: 3,
    maxPerDay: 6,
    minIntervalSec: 60,
    failClosed: true,
  })
  if (!recipientQuota.allowed) {
    return tooManyRequests(
      recipientQuota.retryAfterSec,
      'อีเมลปลายทางได้รับคำเชิญครบโควต้าชั่วคราวแล้ว กรุณาคัดลอกลิงก์เชิญแทน',
    )
  }

  const appUrl = resolveCanonicalAppUrl(env)
  const params = new URLSearchParams({
    invite: verified.roomId,
    room: verified.roomName,
    email: verified.toEmail,
  })
  const inviteUrl = `${appUrl}/welcome?${params.toString()}`

  const resendKey = env.RESEND_API_KEY?.trim()
  const fromAddress =
    env.INVITE_FROM_EMAIL?.trim() || 'WORKHARD <onboarding@resend.dev>'

  if (!resendKey) {
    return json({
      ok: true,
      emailSent: false,
      reason: 'EMAIL_PROVIDER_NOT_CONFIGURED',
      inviteUrl,
    })
  }

  const safeFrom = escapeHtml(verified.fromName)
  const safeRoom = escapeHtml(verified.roomName)
  const safeUrl = escapeHtml(inviteUrl)

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [verified.toEmail],
        subject: `${sanitizeHeaderValue(verified.fromName)} เชิญคุณเข้าร่วมห้อง "${sanitizeHeaderValue(verified.roomName)}" บน WORKHARD`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px; background: #f8fbff; border-radius: 18px; border: 1px solid #dbe6f5;">
            <h2 style="margin: 0 0 8px; color: #192842; font-size: 22px;">WORKHARD</h2>
            <p style="margin: 0 0 18px; color: #475569; font-size: 15px; line-height: 1.6;">
              <strong>${safeFrom}</strong> ได้เชิญคุณเข้าร่วมห้องทำงาน <strong>"${safeRoom}"</strong> บน WORKHARD
            </p>
            <a href="${safeUrl}" style="display: inline-block; padding: 13px 26px; background: #192842; color: #ffffff; text-decoration: none; font-weight: 700; border-radius: 12px; font-size: 15px;">
              คลิกเพื่อเข้าร่วมห้องทำงาน
            </a>
            <p style="margin: 20px 0 0; color: #64748b; font-size: 13px; line-height: 1.5;">
              เข้าสู่ระบบด้วย Google หรือลงทะเบียนด้วยอีเมลนี้ แล้วกดตอบรับคำเชิญเพื่อเข้าห้องได้ทันที
            </p>
            <hr style="margin: 22px 0 14px; border: 0; border-top: 1px solid #dbe6f5;" />
            <p style="margin: 0; color: #64748b; font-size: 11.5px; line-height: 1.6;">
              <strong>แจ้งเตือนความเป็นส่วนตัว (PDPA มาตรา 25):</strong> อีเมลฉบับนี้ถูกส่งตามคำขอของ
              <strong>${safeFrom}</strong> เพื่อเชิญคุณเข้าร่วมห้องทำงานบน WORKHARD เท่านั้น
              เราจะไม่นำอีเมลของคุณไปใช้เพื่อการตลาดหรือส่งโฆษณา
              หากคุณไม่รู้จักผู้เชิญหรือไม่ประสงค์ให้จัดเก็บอีเมลคำเชิญนี้ สามารถละเว้นอีเมลนี้หรือแจ้งขอลบข้อมูลได้ทันทีที่
              <a href="mailto:privacy@pasework.com" style="color: #2563eb;">privacy@pasework.com</a>
              · <a href="${escapeHtml(resolveCanonicalAppUrl(env))}/privacy" style="color: #2563eb;">นโยบายความเป็นส่วนตัว</a>
              · <a href="${escapeHtml(resolveCanonicalAppUrl(env))}/terms" style="color: #2563eb;">เงื่อนไขการใช้งาน</a>
            </p>
          </div>
        `,
      }),
    })

    if (!resp.ok) {
      return json({
        ok: true,
        emailSent: false,
        reason: 'RESEND_REJECTED',
        inviteUrl,
      })
    }

    return json({ ok: true, emailSent: true, inviteUrl })
  } catch {
    return json({
      ok: true,
      emailSent: false,
      reason: 'NETWORK_ERROR',
      inviteUrl,
    })
  }
}

async function handlePaymentSupport(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return json({ error: 'Support service not configured' }, 503)
  }

  const auth = await requireActiveUser(request, env)
  if (!auth.ok) {
    return json({ error: auth.error }, auth.status)
  }

  const supBurst = checkBurstLimit(`support:uid:${auth.uid}`, 3, 15 * 60 * 1000)
  if (!supBurst.allowed) {
    return tooManyRequests(
      supBurst.retryAfterSec,
      'คุณส่งคำร้องติดต่อเจ้าหน้าที่ถี่เกินไป กรุณารอสักครู่',
    )
  }

  const parsed = await readBoundedJson(request)
  if (!parsed.ok) {
    return json({ error: 'Invalid request payload.' }, parsed.status)
  }

  const rawPi =
    typeof parsed.body.paymentIntentId === 'string'
      ? parsed.body.paymentIntentId.trim()
      : ''
  const dedupePi = /^pi_[A-Za-z0-9_]+$/.test(rawPi) ? rawPi : undefined

  try {
    syncEnvToProcess(env)
    const quota = await checkDurableQuota({
      uid: auth.uid,
      bucket: 'payment_support',
      maxPerHour: 3,
      maxPerDay: 8,
      minIntervalSec: 30,
      dedupeKey: dedupePi,
      failClosed: true,
    })
    if (!quota.allowed) {
      return tooManyRequests(
        quota.retryAfterSec,
        quota.reason === 'DUPLICATE_KEY'
          ? 'รายการชำระเงินนี้ได้แจ้งเจ้าหน้าที่ไปแล้ว เจ้าหน้าที่จะติดต่อกลับทางอีเมลภายใน 24 ชม.'
          : 'ครบโควต้าแจ้งปัญหาชั่วคราวแล้ว กรุณารอสักครู่',
      )
    }

    const result = await createPaymentSupportTicket({
      uid: auth.uid,
      email: auth.email,
      paymentIntentId: rawPi,
      productId:
        typeof parsed.body.productId === 'string' ? parsed.body.productId : '',
      productLabel:
        typeof parsed.body.productLabel === 'string'
          ? parsed.body.productLabel
          : '',
      amountThb:
        typeof parsed.body.amountThb === 'number' ? parsed.body.amountThb : 0,
      stripeSecretKey: env.STRIPE_SECRET_KEY,
    })
    return json({ ok: true, ticketId: result.ticketId })
  } catch (err) {
    if (err instanceof Error && err.message === 'OWNER_MISMATCH') {
      return json({ error: 'Forbidden' }, 403)
    }
    const message =
      err instanceof Error ? err.message : 'Failed to submit support request'
    console.error('[payment-support]', message)
    return json({ error: 'Unable to submit support request right now.' }, 500)
  }
}

async function handleWardrobeBuy(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return json({ error: 'Store service not configured' }, 503)
  }

  const auth = await requireActiveUser(request, env)
  if (!auth.ok) {
    return json({ error: auth.error }, auth.status)
  }

  const buyBurst = checkBurstLimit(`wardrobe-buy:uid:${auth.uid}`, 20, 60 * 1000)
  if (!buyBurst.allowed) {
    return tooManyRequests(
      buyBurst.retryAfterSec,
      'ทำรายการซื้อถี่เกินไป กรุณารอสักครู่',
    )
  }

  const parsed = await readBoundedJson(request)
  if (!parsed.ok) {
    return json({ error: 'Invalid request payload.' }, parsed.status)
  }

  const itemKey =
    typeof parsed.body.itemKey === 'string' ? parsed.body.itemKey.trim() : ''
  if (!itemKey || itemKey.length > 32) {
    return json({ error: 'Invalid itemKey' }, 400)
  }

  try {
    syncEnvToProcess(env)
    const result = await purchaseWardrobeItemOnServer({
      uid: auth.uid,
      email: auth.email,
      itemKey,
    })

    if (!result.ok) {
      const status =
        result.code === 'INSUFFICIENT_GOLD'
          ? 409
          : result.code === 'USER_BLOCKED'
            ? 403
            : 400
      return json(result, status)
    }

    return json(result, 200)
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Wardrobe purchase failed'
    console.error('[wardrobe-buy]', message)
    return json({ error: 'Unable to complete purchase right now.' }, 500)
  }
}

async function handleDailyClaim(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return json({ error: 'Service not configured' }, 503)
  }

  const auth = await requireActiveUser(request, env)
  if (!auth.ok) {
    return json({ error: auth.error }, auth.status)
  }

  const claimBurst = checkBurstLimit(`daily-claim:uid:${auth.uid}`, 8, 60 * 1000)
  if (!claimBurst.allowed) {
    return tooManyRequests(claimBurst.retryAfterSec, 'Too many daily claim attempts.')
  }

  try {
    syncEnvToProcess(env)
    const result = await claimDailyLoginOnServer({
      uid: auth.uid,
      email: auth.email,
    })
    if (!result.ok) {
      return json(result, 403)
    }
    return json(result, 200)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Daily claim failed'
    console.error('[daily-claim]', message)
    return json({ error: 'Unable to claim daily reward right now.' }, 500)
  }
}

async function handleAccountDelete(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return json({ error: 'Service not configured' }, 503)
  }

  const auth = await requireActiveUser(request, env)
  if (!auth.ok) {
    return json({ error: auth.error }, auth.status)
  }

  const parsed = await readBoundedJson(request)
  if (!parsed.ok) {
    return json({ error: 'Invalid request payload.' }, parsed.status)
  }

  const requestedUid =
    typeof parsed.body.targetUid === 'string' && parsed.body.targetUid.trim()
      ? parsed.body.targetUid.trim()
      : auth.uid
  const requestedEmail =
    typeof parsed.body.targetEmail === 'string'
      ? parsed.body.targetEmail.trim().toLowerCase()
      : undefined

  const isAdminAction = auth.uid === ADMIN_UID && requestedUid !== auth.uid
  if (requestedUid !== auth.uid && auth.uid !== ADMIN_UID) {
    return json({ error: 'Forbidden' }, 403)
  }
  // Never allow deleting the sole admin account via API
  if (requestedUid === ADMIN_UID) {
    return json({ error: 'Admin account cannot be deleted.' }, 400)
  }

  try {
    syncEnvToProcess(env)
    const result = await deleteAccountCascadeOnServer({
      actorUid: auth.uid,
      actorEmail: auth.email,
      targetUid: requestedUid,
      targetEmail: isAdminAction ? requestedEmail : auth.email,
      isAdminAction,
    })
    return json(result, 200)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Account deletion failed'
    console.error('[account-delete]', message)
    return json({ error: 'Unable to delete account right now.' }, 500)
  }
}

async function handleAdminBlock(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return json({ error: 'Service not configured' }, 503)
  }

  const auth = await requireActiveUser(request, env)
  if (!auth.ok) {
    return json({ error: auth.error }, auth.status)
  }
  if (auth.uid !== ADMIN_UID) {
    return json({ error: 'Forbidden' }, 403)
  }

  const parsed = await readBoundedJson(request)
  if (!parsed.ok) {
    return json({ error: 'Invalid request payload.' }, parsed.status)
  }

  const targetUid =
    typeof parsed.body.targetUid === 'string' ? parsed.body.targetUid.trim() : ''
  const blocked = Boolean(parsed.body.blocked)
  if (!targetUid || targetUid === ADMIN_UID) {
    return json({ error: 'Invalid targetUid' }, 400)
  }

  try {
    syncEnvToProcess(env)
    void syncAdminCustomClaimOnServer(ADMIN_UID)
    const result = await setUserBlockedOnServer({
      adminUid: auth.uid,
      adminEmail: auth.email,
      targetUid,
      blocked,
    })
    return json(result, 200)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Admin block failed'
    console.error('[admin-block]', message)
    return json({ error: 'Unable to update block state right now.' }, 500)
  }
}

async function handleRoomCreate(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return json({ error: 'Service not configured' }, 503)
  const auth = await requireActiveUser(request, env)
  if (!auth.ok) return json({ error: auth.error }, auth.status)
  const burst = checkBurstLimit(`room-create:${auth.uid}`, 10, 60 * 1000)
  if (!burst.allowed) return tooManyRequests(burst.retryAfterSec, 'Too many room creation requests.')
  const parsed = await readBoundedJson(request)
  if (!parsed.ok) return json({ error: 'Invalid payload.' }, parsed.status)
  const body = parsed.body
  try {
    syncEnvToProcess(env)
    const res = await createRoomOnServer({
      uid: auth.uid,
      email: auth.email,
      nickname: typeof body.nickname === 'string' ? body.nickname : auth.email,
      roomId: typeof body.roomId === 'string' ? body.roomId : '',
      name: typeof body.name === 'string' ? body.name : '',
      description: typeof body.description === 'string' ? body.description : '',
      tier: body.tier === 'premium' ? 'premium' : 'office',
      scene:
        body.scene && typeof body.scene === 'object' && !Array.isArray(body.scene)
          ? (body.scene as Record<string, unknown>)
          : {},
    })
    if (!res.ok) return json(res, res.code === 'INVALID_INPUT' ? 400 : 403)
    return json(res, 200)
  } catch (err) {
    console.error('[rooms-create]', err instanceof Error ? err.message : err)
    return json({ error: 'Unable to create room right now.' }, 500)
  }
}

async function handleRoomUpgrade(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return json({ error: 'Service not configured' }, 503)
  const auth = await requireActiveUser(request, env)
  if (!auth.ok) return json({ error: auth.error }, auth.status)
  const parsed = await readBoundedJson(request)
  if (!parsed.ok) return json({ error: 'Invalid payload.' }, parsed.status)
  const roomId = typeof parsed.body.roomId === 'string' ? parsed.body.roomId : ''
  try {
    syncEnvToProcess(env)
    const res = await upgradeRoomOnServer({ uid: auth.uid, roomId })
    if (!res.ok) return json(res, res.code === 'NOT_FOUND' ? 404 : 403)
    return json(res, 200)
  } catch (err) {
    console.error('[rooms-upgrade]', err instanceof Error ? err.message : err)
    return json({ error: 'Unable to upgrade room right now.' }, 500)
  }
}

async function handleRoomProjectCreate(
  request: Request,
  env: Env,
): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return json({ error: 'Service not configured' }, 503)
  const auth = await requireActiveUser(request, env)
  if (!auth.ok) return json({ error: auth.error }, auth.status)
  const burst = checkBurstLimit(`proj-create:${auth.uid}`, 20, 60 * 1000)
  if (!burst.allowed) return tooManyRequests(burst.retryAfterSec, 'Too many project requests.')
  const parsed = await readBoundedJson(request)
  if (!parsed.ok) return json({ error: 'Invalid payload.' }, parsed.status)
  const roomId = typeof parsed.body.roomId === 'string' ? parsed.body.roomId : ''
  const project =
    parsed.body.project &&
    typeof parsed.body.project === 'object' &&
    !Array.isArray(parsed.body.project)
      ? (parsed.body.project as Record<string, unknown>)
      : null
  if (!project) return json({ error: 'Invalid project payload.' }, 400)
  try {
    syncEnvToProcess(env)
    const res = await createRoomProjectOnServer({
      uid: auth.uid,
      roomId,
      project,
    })
    if (!res.ok) return json(res, res.code === 'NOT_FOUND' ? 404 : 403)
    return json(res, 200)
  } catch (err) {
    console.error('[rooms-project-create]', err instanceof Error ? err.message : err)
    return json({ error: 'Unable to create project right now.' }, 500)
  }
}

async function handleRoomInviteCheck(
  request: Request,
  env: Env,
): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const auth = await requireActiveUser(request, env)
  if (!auth.ok) {
    return json({ error: auth.error }, auth.status)
  }

  const ipBurst = checkBurstLimit(
    `inv-chk:ip:${getClientIp(request)}`,
    20,
    10 * 60 * 1000,
  )
  if (!ipBurst.allowed) {
    return tooManyRequests(
      ipBurst.retryAfterSec,
      'ส่งคำเชิญถี่เกินไปจากเครือข่ายนี้ กรุณารอสักครู่',
    )
  }

  const uidBurst = checkBurstLimit(`inv-chk:uid:${auth.uid}`, 10, 10 * 60 * 1000)
  if (!uidBurst.allowed) {
    return tooManyRequests(
      uidBurst.retryAfterSec,
      'ส่งคำเชิญถี่เกินไป กรุณารอสักครู่แล้วลองใหม่',
    )
  }

  const parsed = await readBoundedJson(request)
  if (!parsed.ok) {
    return json({ error: 'Invalid invite payload.' }, parsed.status)
  }

  const rawEmail =
    typeof parsed.body.email === 'string' ? parsed.body.email.trim() : ''
  const check = await verifyDeliverableEmailOnServer(rawEmail)
  if (!check.ok) {
    return json(
      {
        ok: false,
        code: check.code,
        suggestion: check.suggestion,
        error: 'Invalid or undeliverable email address.',
      },
      400,
    )
  }

  if (check.normalized === auth.email) {
    return json(
      { ok: false, code: 'SELF_INVITE', error: 'Cannot invite yourself.' },
      400,
    )
  }

  if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    syncEnvToProcess(env)
    const durable = await checkDurableQuota({
      uid: auth.uid,
      bucket: 'invite_verify',
      maxPerHour: 15,
      maxPerDay: 35,
      minIntervalSec: 3,
      failClosed: true,
    })
    if (!durable.allowed) {
      return tooManyRequests(
        durable.retryAfterSec,
        'ครบโควต้าการเชิญชั่วคราวแล้ว กรุณารอสักครู่แล้วลองใหม่',
      )
    }
  }

  return json({ ok: true, normalized: check.normalized }, 200)
}

async function handleProjectReward(
  request: Request,
  env: Env,
): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return json({ error: 'Service not configured' }, 503)
  const auth = await requireActiveUser(request, env)
  if (!auth.ok) return json({ error: auth.error }, auth.status)
  const burst = checkBurstLimit(`proj-reward:${auth.uid}`, 8, 60 * 1000)
  if (!burst.allowed) return tooManyRequests(burst.retryAfterSec, 'Too many reward claims.')
  try {
    syncEnvToProcess(env)
    const res = await claimProjectCompletionRewardOnServer({ uid: auth.uid })
    return json(res, 200)
  } catch (err) {
    console.error('[project-reward]', err instanceof Error ? err.message : err)
    return json({ error: 'Unable to process reward right now.' }, 500)
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    switch (url.pathname) {
      case '/api/promptpay-create':
        return handlePromptPayCreate(request, env)
      case '/api/promptpay-status':
        return handlePromptPayStatus(request, env)
      case '/api/promptpay-webhook':
        return handlePromptPayWebhook(request, env)
      case '/api/send-invite-email':
        return handleSendInviteEmail(request, env)
      case '/api/payment-support':
        return handlePaymentSupport(request, env)
      case '/api/wardrobe-buy':
        return handleWardrobeBuy(request, env)
      case '/api/daily-claim':
        return handleDailyClaim(request, env)
      case '/api/account-delete':
        return handleAccountDelete(request, env)
      case '/api/admin-block':
        return handleAdminBlock(request, env)
      case '/api/rooms/create':
        return handleRoomCreate(request, env)
      case '/api/rooms/upgrade':
        return handleRoomUpgrade(request, env)
      case '/api/rooms/project-create':
        return handleRoomProjectCreate(request, env)
      case '/api/rooms/invite-check':
        return handleRoomInviteCheck(request, env)
      case '/api/project-reward':
        return handleProjectReward(request, env)
      default:
        if (url.pathname.startsWith('/api/')) {
          return json({ error: 'Not found' }, 404)
        }
        return env.ASSETS.fetch(request)
    }
  },

  async scheduled(
    _event: { scheduledTime: number; cron: string },
    env: Env,
  ): Promise<void> {
    if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return
    try {
      syncEnvToProcess(env)
      const [purgeRes, goldRes] = await Promise.all([
        purgeExpiredSoftDeletedRoomsOnServer(),
        sweepExpiredGoldUsersOnServer(),
      ])
      console.log(
        '[cron:daily]',
        JSON.stringify({ ...purgeRes, ...goldRes }),
      )
    } catch (err) {
      console.error(
        '[cron:daily]',
        err instanceof Error ? err.message : String(err),
      )
    }
  },
}
