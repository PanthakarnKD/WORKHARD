import {
  collection,
  doc,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore'
import { getWorkhardFirestore } from './firestore'

export type PaymentSupportStatus = 'open' | 'resolved' | 'refunded'

export type PaymentSupportTicket = {
  id: string
  ticketId: string
  status: PaymentSupportStatus
  uid: string
  email: string
  nickname: string
  userCurrentGold: number
  userCurrentPlan: string
  paymentIntentId: string
  chargeId: string
  productId: string
  productLabel: string
  amountExpectedThb: number
  amountReceivedThb: number
  amountRefundedThb: number
  currency: string
  stripeStatus: string
  moneyReceived: boolean
  refunded: boolean
  firestoreFulfilled: boolean
  cancellationReason: string
  lastPaymentError: string
  stripeCreatedAt: string
  livemode: boolean
  stripeDashboardUrl: string
  diagnosisTh: string
  createdAtMs: number
}

function asStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}

function asNum(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : fallback
}

export async function listPaymentSupportTickets(
  max = 100,
): Promise<PaymentSupportTicket[]> {
  const db = getWorkhardFirestore()
  const q = query(
    collection(db, 'workhard_payment_support'),
    orderBy('createdAtMs', 'desc'),
    limit(max),
  )
  const snap = await getDocsFromServer(q)
  return snap.docs.map((entry) => {
    const d = entry.data()
    const rawStatus = asStr(d.status, 'open')
    const status: PaymentSupportStatus =
      rawStatus === 'resolved' || rawStatus === 'refunded' ? rawStatus : 'open'
    return {
      id: entry.id,
      ticketId: asStr(d.ticketId, entry.id),
      status,
      uid: asStr(d.uid),
      email: asStr(d.email),
      nickname: asStr(d.nickname),
      userCurrentGold: asNum(d.userCurrentGold),
      userCurrentPlan: asStr(d.userCurrentPlan, 'member'),
      paymentIntentId: asStr(d.paymentIntentId),
      chargeId: asStr(d.chargeId),
      productId: asStr(d.productId),
      productLabel: asStr(d.productLabel),
      amountExpectedThb: asNum(d.amountExpectedThb),
      amountReceivedThb: asNum(d.amountReceivedThb),
      amountRefundedThb: asNum(d.amountRefundedThb),
      currency: asStr(d.currency, 'thb'),
      stripeStatus: asStr(d.stripeStatus, 'unknown'),
      moneyReceived: d.moneyReceived === true,
      refunded: d.refunded === true,
      firestoreFulfilled: d.firestoreFulfilled === true,
      cancellationReason: asStr(d.cancellationReason),
      lastPaymentError: asStr(d.lastPaymentError),
      stripeCreatedAt: asStr(d.stripeCreatedAt),
      livemode: d.livemode !== false,
      stripeDashboardUrl: asStr(d.stripeDashboardUrl),
      diagnosisTh: asStr(d.diagnosisTh),
      createdAtMs: asNum(d.createdAtMs),
    }
  })
}

export async function updatePaymentSupportStatus(
  ticketId: string,
  status: PaymentSupportStatus,
): Promise<void> {
  const db = getWorkhardFirestore()
  await updateDoc(doc(db, 'workhard_payment_support', ticketId), {
    status,
    updatedAtMs: Date.now(),
  })
}
