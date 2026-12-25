import { FieldValue } from 'firebase-admin/firestore'
import { getAdminFirestore } from './_firebaseAdmin.js'
import { STORE_CATALOG } from './_catalog.js'

export type FulfillResult = {
  alreadyFulfilled: boolean
  productId: string
  goldCoins?: number
  goldExpiresAt?: number | null
}

/**
 * Idempotent, atomic fulfillment via Firestore Transaction.
 * Guarantees each Stripe PaymentIntent can credit a user AT MOST ONCE.
 */
export async function fulfillPromptPayOrder(input: {
  paymentIntentId: string
  uid: string
  email: string
  productId: string
  amountThb: number
}): Promise<FulfillResult> {
  const product = STORE_CATALOG[input.productId]
  if (!product) {
    throw new Error(`Unknown product: ${input.productId}`)
  }

  const db = getAdminFirestore()
  const paymentRef = db.collection('workhard_payments').doc(input.paymentIntentId)
  const userRef = db.collection('workhard_users').doc(input.uid)
  const normEmail = input.email.trim().toLowerCase()
  const dirRef = normEmail
    ? db.collection('workhard_user_emails').doc(normEmail)
    : null

  const result = await db.runTransaction(async (tx) => {
    const paySnap = await tx.get(paymentRef)
    if (paySnap.exists && paySnap.data()?.status === 'fulfilled') {
      return {
        alreadyFulfilled: true,
        productId: input.productId,
      } satisfies FulfillResult
    }

    const userSnap = await tx.get(userRef)
    const rawUser = userSnap.exists ? userSnap.data() ?? {} : {}
    const currentGold =
      typeof rawUser.goldCoins === 'number' && Number.isFinite(rawUser.goldCoins)
        ? Math.max(0, Math.floor(rawUser.goldCoins))
        : 0
    const currentExpiry =
      typeof rawUser.goldExpiresAt === 'number' &&
      Number.isFinite(rawUser.goldExpiresAt)
        ? rawUser.goldExpiresAt
        : null

    let nextGold = currentGold
    let nextExpiry = currentExpiry
    let nextPlan: 'member' | 'gold' =
      rawUser.plan === 'gold' && currentExpiry !== null && currentExpiry > Date.now()
        ? 'gold'
        : 'member'

    if (product.kind === 'gold') {
      nextGold = Math.min(1_000_000, currentGold + product.gold)
    } else {
      const now = Date.now()
      const base =
        currentExpiry !== null && currentExpiry > now ? currentExpiry : now
      nextExpiry = base + product.days * 86_400_000
      nextPlan = 'gold'
    }

    const userUpdate: Record<string, unknown> = {
      uid: input.uid,
      email: normEmail,
      goldCoins: nextGold,
      plan: nextPlan,
      goldExpiresAt: nextExpiry,
      updatedAt: FieldValue.serverTimestamp(),
    }

    if (userSnap.exists) {
      tx.update(userRef, userUpdate)
    } else {
      tx.set(userRef, {
        ...userUpdate,
        nickname: normEmail.split('@')[0] || 'User',
        blocked: false,
        lastSeen: Date.now(),
      })
    }

    tx.set(paymentRef, {
      paymentIntentId: input.paymentIntentId,
      uid: input.uid,
      email: normEmail,
      productId: product.id,
      kind: product.kind,
      amountThb: input.amountThb,
      status: 'fulfilled',
      fulfilledAt: FieldValue.serverTimestamp(),
    })

    const auditRef = db.collection('workhard_audit_logs').doc()
    tx.set(auditRef, {
      actorUid: input.uid,
      actorEmail: normEmail,
      actorNickname:
        typeof rawUser.nickname === 'string' && rawUser.nickname
          ? rawUser.nickname
          : normEmail.split('@')[0] || 'User',
      action:
        product.kind === 'gold' ? 'gold_adjusted' : 'gold_member_granted',
      detail: `PromptPay auto-fulfilled ${product.labelEn} (฿${input.amountThb}, PI: ${input.paymentIntentId})`,
      createdAt: FieldValue.serverTimestamp(),
    })

    return {
      alreadyFulfilled: false,
      productId: product.id,
      goldCoins: nextGold,
      goldExpiresAt: nextExpiry,
    } satisfies FulfillResult
  })

  // Sync Gold Member badge to public email directory so friends see GOLD immediately
  if (!result.alreadyFulfilled && product.kind === 'member' && dirRef) {
    try {
      await dirRef.update({
        plan: 'gold',
        updatedAt: FieldValue.serverTimestamp(),
      })
    } catch {
      // Directory doc may not exist yet if user hasn't published profile.
    }
  }

  return result
}
