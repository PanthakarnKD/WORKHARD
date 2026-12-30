import Stripe from 'stripe'
import { randomBytes } from 'node:crypto'
import { getGoogleAccessToken } from './_firebaseAdmin.js'
import { STORE_CATALOG } from './_catalog.js'

export type PaymentSupportTicketResult = {
  ticketId: string
  stripeStatus: string
  moneyReceived: boolean
  firestoreFulfilled: boolean
  diagnosisTh: string
}

type FsVal =
  | { stringValue: string }
  | { integerValue: string }
  | { booleanValue: boolean }
  | { nullValue: null }

function makeTicketId(): string {
  const d = new Date()
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`
  const rand = randomBytes(3).toString('hex').toUpperCase()
  return `SUP-${ymd}-${rand}`
}

function readFsStr(fields: Record<string, FsVal> | undefined, key: string): string {
  const v = fields?.[key]
  return v && 'stringValue' in v ? v.stringValue : ''
}

function readFsInt(fields: Record<string, FsVal> | undefined, key: string): number {
  const v = fields?.[key]
  if (v && 'integerValue' in v) {
    const n = Number(v.integerValue)
    return Number.isFinite(n) ? n : 0
  }
  return 0
}

/**
 * Collects full Stripe PaymentIntent + Charge + Firestore receipt diagnostics
 * and stores an admin-only support ticket in `workhard_payment_support/{ticketId}`
 * so the owner can inspect exact status and issue refunds cleanly.
 */
export async function createPaymentSupportTicket(input: {
  uid: string
  email: string
  paymentIntentId: string
  productId: string
  productLabel: string
  amountThb: number
  stripeSecretKey?: string
}): Promise<PaymentSupportTicketResult> {
  const ticketId = makeTicketId()
  const cleanPi = /^pi_[A-Za-z0-9_]+$/.test(input.paymentIntentId.trim())
    ? input.paymentIntentId.trim()
    : ''
  const normEmail = input.email.trim().toLowerCase()
  const catalogProduct = Object.prototype.hasOwnProperty.call(
    STORE_CATALOG,
    input.productId,
  )
    ? STORE_CATALOG[input.productId]
    : undefined

  let stripeStatus = cleanPi ? 'unknown' : 'no_payment_id'
  let moneyReceived = false
  let amountReceivedThb = 0
  const safeInputAmount =
    typeof input.amountThb === 'number' && Number.isFinite(input.amountThb)
      ? Math.min(1_000_000, Math.max(0, Math.round(input.amountThb)))
      : 0
  let amountExpectedThb = catalogProduct?.priceThb ?? safeInputAmount
  let currency = 'thb'
  let chargeId = ''
  let refunded = false
  let amountRefundedThb = 0
  let cancellationReason = ''
  let lastPaymentError = ''
  let stripeCreatedAt = ''
  let livemode = true
  let resolvedProductId = (input.productId || '').trim().slice(0, 64)
  let resolvedProductLabel = (
    catalogProduct?.labelTh ||
    input.productLabel ||
    resolvedProductId ||
    '-'
  )
    .trim()
    .slice(0, 120)

  // 1. Inspect live Stripe PaymentIntent + Charge if paymentIntentId was provided
  if (cleanPi && input.stripeSecretKey?.trim()) {
    try {
      const stripe = new Stripe(input.stripeSecretKey.trim())
      const intent = await stripe.paymentIntents.retrieve(cleanPi, {
        expand: ['latest_charge'],
      })
      // Enforce ownership strictly so users cannot probe another customer's or unrelated payment
      if (!intent.metadata?.uid || intent.metadata.uid !== input.uid) {
        throw new Error('OWNER_MISMATCH')
      }
      {
        stripeStatus = intent.status
        livemode = Boolean(intent.livemode)
        currency = intent.currency || 'thb'
        amountExpectedThb = Math.round(intent.amount / 100)
        amountReceivedThb = Math.round(intent.amount_received / 100)
        moneyReceived = intent.status === 'succeeded' && intent.amount_received > 0
        cancellationReason = intent.cancellation_reason || ''
        stripeCreatedAt = new Date(intent.created * 1000).toISOString()

        if (intent.metadata?.productId) {
          resolvedProductId = intent.metadata.productId
          const p = STORE_CATALOG[resolvedProductId]
          if (p) resolvedProductLabel = p.labelTh
        }

        if (intent.last_payment_error) {
          const e = intent.last_payment_error
          const parts = [e.code, e.decline_code, e.message].filter(Boolean)
          lastPaymentError = parts.join(' — ').slice(0, 400)
        }

        const charge =
          intent.latest_charge && typeof intent.latest_charge === 'object'
            ? (intent.latest_charge as Stripe.Charge)
            : null
        if (charge) {
          chargeId = charge.id
          refunded = Boolean(charge.refunded)
          amountRefundedThb = Math.round((charge.amount_refunded || 0) / 100)
          if (!lastPaymentError && (charge.failure_code || charge.failure_message)) {
            lastPaymentError = [charge.failure_code, charge.failure_message]
              .filter(Boolean)
              .join(' — ')
              .slice(0, 400)
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'OWNER_MISMATCH') {
        throw err
      }
      stripeStatus = 'lookup_error'
      lastPaymentError =
        err instanceof Error ? err.message.slice(0, 300) : 'Stripe lookup failed'
    }
  }

  // 2. Inspect Firestore receipt + user state via REST API
  const { token, projectId } = await getGoogleAccessToken()
  const dbBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }

  let firestoreFulfilled = false
  if (cleanPi) {
    const payResp = await fetch(
      `${dbBase}/workhard_payments/${encodeURIComponent(cleanPi)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    ).catch(() => null)
    if (payResp?.ok) {
      const payJson = (await payResp.json()) as { fields?: Record<string, FsVal> }
      firestoreFulfilled = readFsStr(payJson.fields, 'status') === 'fulfilled'
    }
  }

  let userNickname = normEmail.split('@')[0] || 'User'
  let userCurrentGold = 0
  let userCurrentPlan = 'member'
  const userResp = await fetch(
    `${dbBase}/workhard_users/${encodeURIComponent(input.uid)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  ).catch(() => null)
  if (userResp?.ok) {
    const uJson = (await userResp.json()) as { fields?: Record<string, FsVal> }
    userNickname = readFsStr(uJson.fields, 'nickname') || userNickname
    userCurrentGold = readFsInt(uJson.fields, 'goldCoins')
    userCurrentPlan = readFsStr(uJson.fields, 'plan') || 'member'
  }

  // 3. Build automatic human-readable Thai diagnosis for Admin
  let diagnosisTh: string
  if (!cleanPi) {
    diagnosisTh = 'ℹ️ ไม่มีรหัส PaymentIntent แนบมา (ลูกค้ากดติดต่อจากหน้าร้านค้า)'
  } else if (refunded) {
    diagnosisTh = `💸 รายการนี้ถูกคืนเงินแล้วใน Stripe (฿${amountRefundedThb})`
  } else if (moneyReceived && !firestoreFulfilled) {
    diagnosisTh = `⚠️ เงินเข้า Stripe จริง (฿${amountReceivedThb}) แต่ระบบยังไม่ได้เติมของ — แนะนำเติมของหรือคืนเงิน`
  } else if (moneyReceived && firestoreFulfilled) {
    diagnosisTh = `✅ เงินเข้า Stripe จริง (฿${amountReceivedThb}) และระบบเติมของเข้าบัญชีเรียบร้อยแล้ว`
  } else if (stripeStatus === 'canceled' || lastPaymentError) {
    diagnosisTh = `❌ ชำระไม่สำเร็จ / ถูกยกเลิก (เงินยังไม่เข้า Stripe${cancellationReason ? `: ${cancellationReason}` : ''})`
  } else if (stripeStatus === 'requires_action' || stripeStatus === 'processing') {
    diagnosisTh = '⏳ ยังไม่มีเงินเข้า Stripe (รอสแกนโอน / QR หมดอายุ หรือกำลังประมวลผล)'
  } else {
    diagnosisTh = `🔎 สถานะ Stripe: ${stripeStatus} (ยอดเงินเข้า ฿${amountReceivedThb})`
  }

  const stripeDashboardUrl = cleanPi
    ? `https://dashboard.stripe.com/${livemode ? '' : 'test/'}payments/${encodeURIComponent(cleanPi)}`
    : ''

  // 4. Persist complete support ticket in Firestore `workhard_payment_support/{ticketId}`
  const docFields: Record<string, FsVal> = {
    ticketId: { stringValue: ticketId },
    status: { stringValue: 'open' },
    uid: { stringValue: input.uid },
    email: { stringValue: normEmail },
    nickname: { stringValue: userNickname },
    userCurrentGold: { integerValue: String(userCurrentGold) },
    userCurrentPlan: { stringValue: userCurrentPlan },
    paymentIntentId: { stringValue: cleanPi },
    chargeId: { stringValue: chargeId },
    productId: { stringValue: resolvedProductId },
    productLabel: { stringValue: resolvedProductLabel },
    amountExpectedThb: { integerValue: String(amountExpectedThb) },
    amountReceivedThb: { integerValue: String(amountReceivedThb) },
    amountRefundedThb: { integerValue: String(amountRefundedThb) },
    currency: { stringValue: currency },
    stripeStatus: { stringValue: stripeStatus },
    moneyReceived: { booleanValue: moneyReceived },
    refunded: { booleanValue: refunded },
    firestoreFulfilled: { booleanValue: firestoreFulfilled },
    cancellationReason: { stringValue: cancellationReason },
    lastPaymentError: { stringValue: lastPaymentError },
    stripeCreatedAt: { stringValue: stripeCreatedAt },
    livemode: { booleanValue: livemode },
    stripeDashboardUrl: { stringValue: stripeDashboardUrl },
    diagnosisTh: { stringValue: diagnosisTh },
    createdAtMs: { integerValue: String(Date.now()) },
  }

  const saveResp = await fetch(
    `${dbBase}/workhard_payment_support?documentId=${encodeURIComponent(ticketId)}`,
    {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ fields: docFields }),
    },
  )
  if (!saveResp.ok) {
    const errText = await saveResp.text().catch(() => '')
    throw new Error(`Failed to store support ticket (${saveResp.status}): ${errText}`)
  }

  return {
    ticketId,
    stripeStatus,
    moneyReceived,
    firestoreFulfilled,
    diagnosisTh,
  }
}
