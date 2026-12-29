import Stripe from 'stripe'
import { STORE_CATALOG } from '../api/_catalog'
import { fulfillPromptPayOrder } from '../api/_fulfill'
import { createPaymentSupportTicket } from '../api/_paymentSupport'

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

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Cache-Control': 'no-store',
    },
  })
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

async function verifyBearerUser(
  request: Request,
  apiKey?: string,
): Promise<{ uid: string; email: string } | null> {
  const header = request.headers.get('authorization') || ''
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  if (!match) return null

  const cleanKey = apiKey?.trim()
  if (!cleanKey) return null

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cleanKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: match[1] }),
      },
    )
    if (!resp.ok) return null
    const data = (await resp.json()) as {
      users?: Array<{
        localId?: string
        email?: string
        emailVerified?: boolean
        disabled?: boolean
      }>
    }
    const u = data.users?.[0]
    if (!u?.localId || !u.email || !u.emailVerified || u.disabled) {
      return null
    }
    return { uid: u.localId, email: u.email.trim().toLowerCase() }
  } catch {
    return null
  }
}

function ensureProcessEnv(env: Env) {
  if (typeof process !== 'undefined' && process.env) {
    if (env.FIREBASE_SERVICE_ACCOUNT_JSON && !process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON = env.FIREBASE_SERVICE_ACCOUNT_JSON
    }
    if (env.VITE_FIREBASE_API_KEY && !process.env.VITE_FIREBASE_API_KEY) {
      process.env.VITE_FIREBASE_API_KEY = env.VITE_FIREBASE_API_KEY
    }
  }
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
        error:
          'PromptPay gateway is not configured on the server yet. Add STRIPE_SECRET_KEY and FIREBASE_SERVICE_ACCOUNT_JSON as Worker Secrets.',
      },
      503,
    )
  }

  const user = await verifyBearerUser(request, env.VITE_FIREBASE_API_KEY)
  if (!user) {
    return json(
      { error: 'Unauthorized: verified Firebase session required.' },
      401,
    )
  }

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    body = {}
  }

  const productId = typeof body.productId === 'string' ? body.productId : ''
  const product = Object.prototype.hasOwnProperty.call(STORE_CATALOG, productId)
    ? STORE_CATALOG[productId]
    : undefined
  if (!product) {
    return json({ error: 'Invalid productId.' }, 400)
  }

  try {
    const reqOrigin = new URL(request.url).origin
    const appUrl = env.APP_URL?.trim().replace(/\/+$/, '') || reqOrigin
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
          email: user.email,
        },
      },
      description: `WORKHARD — ${product.labelEn}`,
      metadata: {
        uid: user.uid,
        email: user.email,
        productId: product.id,
        priceThb: String(product.priceThb),
      },
    })

    const qr = intent.next_action?.promptpay_display_qr_code
    if (!qr) {
      return json(
        {
          error:
            'Stripe did not return a PromptPay QR code. Ensure PromptPay is enabled in your Stripe Thailand dashboard.',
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
    return json({ error: message }, 500)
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

  const user = await verifyBearerUser(request, env.VITE_FIREBASE_API_KEY)
  if (!user) {
    return json({ error: 'Unauthorized' }, 401)
  }

  const id = (new URL(request.url).searchParams.get('id') || '').trim()
  if (!/^pi_[A-Za-z0-9_]+$/.test(id)) {
    return json({ error: 'Invalid paymentIntentId' }, 400)
  }

  try {
    ensureProcessEnv(env)
    const stripe = new Stripe(secretKey)
    const intent = await stripe.paymentIntents.retrieve(id)
    if (intent.metadata?.uid !== user.uid) {
      return json({ error: 'Forbidden' }, 403)
    }

    if (intent.status === 'succeeded') {
      const productId = intent.metadata?.productId || ''
      const amountThb = Math.round(intent.amount_received / 100)
      const fulfilled = await fulfillPromptPayOrder({
        paymentIntentId: intent.id,
        uid: user.uid,
        email: user.email,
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

  const sig = request.headers.get('stripe-signature')
  if (!sig) {
    return json({ error: 'Missing stripe-signature header' }, 400)
  }

  let event: Stripe.Event
  try {
    const rawBody = await request.text()
    const stripe = new Stripe(secretKey)
    event = await stripe.webhooks.constructEventAsync(
      rawBody,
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
    ensureProcessEnv(env)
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

  const user = await verifyBearerUser(request, env.VITE_FIREBASE_API_KEY)
  if (!user) {
    return json({ error: 'Unauthorized' }, 401)
  }

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    body = {}
  }

  const toEmail =
    typeof body.toEmail === 'string' ? body.toEmail.trim().toLowerCase() : ''
  const roomName =
    typeof body.roomName === 'string' ? body.roomName.trim().slice(0, 80) : ''
  const fromName =
    typeof body.fromName === 'string'
      ? body.fromName.trim().slice(0, 50)
      : 'WORKHARD Member'
  const inviteUrl =
    typeof body.inviteUrl === 'string' ? body.inviteUrl.trim() : ''

  const reqOrigin = new URL(request.url).origin
  const allowedOrigins = new Set<string>([
    'https://workhard.pasework.workers.dev',
    reqOrigin,
  ])
  const configuredAppUrl = env.APP_URL?.trim().replace(/\/+$/, '')
  if (configuredAppUrl && configuredAppUrl.startsWith('https://')) {
    allowedOrigins.add(configuredAppUrl)
  }

  let parsedInviteUrl: URL | null
  try {
    parsedInviteUrl = new URL(inviteUrl)
  } catch {
    parsedInviteUrl = null
  }

  if (
    !toEmail ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail) ||
    !roomName ||
    !parsedInviteUrl ||
    parsedInviteUrl.protocol !== 'https:' ||
    !allowedOrigins.has(parsedInviteUrl.origin) ||
    parsedInviteUrl.pathname !== '/welcome'
  ) {
    return json({ error: 'Invalid invite payload' }, 400)
  }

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

  const safeFrom = escapeHtml(fromName)
  const safeRoom = escapeHtml(roomName)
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
        to: [toEmail],
        subject: `${sanitizeHeaderValue(fromName)} เชิญคุณเข้าร่วมห้อง "${sanitizeHeaderValue(roomName)}" บน WORKHARD`,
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

  const user = await verifyBearerUser(request, env.VITE_FIREBASE_API_KEY)
  if (!user) {
    return json({ error: 'Unauthorized' }, 401)
  }

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    body = {}
  }

  try {
    ensureProcessEnv(env)
    const result = await createPaymentSupportTicket({
      uid: user.uid,
      email: user.email,
      paymentIntentId:
        typeof body.paymentIntentId === 'string' ? body.paymentIntentId : '',
      productId: typeof body.productId === 'string' ? body.productId : '',
      productLabel:
        typeof body.productLabel === 'string' ? body.productLabel : '',
      amountThb: typeof body.amountThb === 'number' ? body.amountThb : 0,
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
      default:
        if (url.pathname.startsWith('/api/')) {
          return json({ error: 'Not found' }, 404)
        }
        return env.ASSETS.fetch(request)
    }
  },
}
