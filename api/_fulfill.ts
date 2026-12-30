import { randomUUID } from 'node:crypto'
import { getGoogleAccessToken } from './_firebaseAdmin.js'
import { STORE_CATALOG } from './_catalog.js'

export type FulfillResult = {
  alreadyFulfilled: boolean
  productId: string
  goldCoins?: number
  goldExpiresAt?: number | null
}

type FsValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }

type FsDoc = {
  name?: string
  fields?: Record<string, FsValue>
}

function readStr(fields: Record<string, FsValue> | undefined, key: string): string {
  const v = fields?.[key]
  return v && 'stringValue' in v ? v.stringValue : ''
}

function readNum(
  fields: Record<string, FsValue> | undefined,
  key: string,
): number | null {
  const v = fields?.[key]
  if (!v) return null
  if ('integerValue' in v) {
    const n = Number(v.integerValue)
    return Number.isFinite(n) ? n : null
  }
  if ('doubleValue' in v) {
    return Number.isFinite(v.doubleValue) ? v.doubleValue : null
  }
  return null
}

/**
 * Idempotent, atomic fulfillment via Cloud Firestore REST API Transactions.
 * Guarantees each Stripe PaymentIntent can credit a user AT MOST ONCE
 * using both a transaction read AND a storage-level `currentDocument: { exists: false }`
 * precondition on `workhard_payments/{paymentIntentId}`, plus strict THB amount verification.
 */
export async function fulfillPromptPayOrder(input: {
  paymentIntentId: string
  uid: string
  email: string
  productId: string
  amountThb: number
  currency?: string
  amountReceivedSatang?: number
}): Promise<FulfillResult> {
  if (!/^pi_[A-Za-z0-9_]+$/.test(input.paymentIntentId)) {
    throw new Error('Invalid paymentIntentId')
  }
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(input.uid)) {
    throw new Error('Invalid uid')
  }
  const product = Object.prototype.hasOwnProperty.call(
    STORE_CATALOG,
    input.productId,
  )
    ? STORE_CATALOG[input.productId]
    : undefined
  if (!product) {
    throw new Error(`Unknown product: ${input.productId}`)
  }

  // Strict mandatory currency & paid-amount check against authoritative server catalog
  if (!input.currency || input.currency.toLowerCase() !== 'thb') {
    throw new Error(`Invalid currency: ${input.currency || 'missing'}`)
  }
  const expectedSatang = product.priceThb * 100
  if (
    typeof input.amountReceivedSatang !== 'number' ||
    !Number.isFinite(input.amountReceivedSatang) ||
    input.amountReceivedSatang < expectedSatang
  ) {
    throw new Error(
      `Underpayment detected: received ${String(input.amountReceivedSatang)} satang, expected ${expectedSatang}`,
    )
  }
  if (input.amountThb < product.priceThb) {
    throw new Error(
      `Underpayment detected: received ฿${input.amountThb}, expected ฿${product.priceThb}`,
    )
  }

  const { token, projectId } = await getGoogleAccessToken()
  const dbBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`
  const docRoot = `projects/${projectId}/databases/(default)/documents`
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }

  const payPath = `workhard_payments/${encodeURIComponent(input.paymentIntentId)}`
  const userPath = `workhard_users/${encodeURIComponent(input.uid)}`
  const wsPath = `workhard_workspaces/${encodeURIComponent(input.uid)}`
  const normEmail = input.email.trim().toLowerCase()

  const MAX_ATTEMPTS = 4
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const beginResp = await fetch(`${dbBase}:beginTransaction`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ options: { readWrite: {} } }),
    })
    if (!beginResp.ok) {
      throw new Error(`Firestore beginTransaction failed (${beginResp.status})`)
    }
    const { transaction } = (await beginResp.json()) as { transaction: string }

    const getDocInTx = async (relPath: string): Promise<FsDoc | null> => {
      const resp = await fetch(
        `${dbBase}/${relPath}?transaction=${encodeURIComponent(transaction)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      )
      if (resp.status === 404) return null
      if (!resp.ok) {
        throw new Error(`Firestore get failed (${resp.status}) for ${relPath}`)
      }
      return (await resp.json()) as FsDoc
    }

    const rollback = async () => {
      await fetch(`${dbBase}:rollback`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ transaction }),
      }).catch(() => {})
    }

    try {
      // 1. Check idempotency inside transaction
      const payDoc = await getDocInTx(payPath)
      if (payDoc && readStr(payDoc.fields, 'status') === 'fulfilled') {
        const existingUser = await getDocInTx(userPath)
        await rollback()
        return {
          alreadyFulfilled: true,
          productId: input.productId,
          goldCoins: Math.max(
            0,
            Math.floor(readNum(existingUser?.fields, 'goldCoins') ?? 0),
          ),
          goldExpiresAt: readNum(existingUser?.fields, 'goldExpiresAt'),
        }
      }

      // 2. Read user + workspace inside the same transaction
      const [userDoc, wsDoc] = await Promise.all([
        getDocInTx(userPath),
        getDocInTx(wsPath),
      ])
      const uFields = userDoc?.fields
      const currentGold = Math.max(
        0,
        Math.floor(readNum(uFields, 'goldCoins') ?? 0),
      )
      const currentExpiry = readNum(uFields, 'goldExpiresAt')
      const currentPlan = readStr(uFields, 'plan')
      // Always prefer verified token/metadata email over potentially stale user doc email
      const safeEmail = normEmail || readStr(uFields, 'email').trim().toLowerCase()
      const currentNickname =
        readStr(uFields, 'nickname') || safeEmail.split('@')[0] || 'User'

      let nextGold = currentGold
      let nextExpiry = currentExpiry
      let nextPlan: 'member' | 'gold' =
        currentPlan === 'gold' &&
        currentExpiry !== null &&
        currentExpiry > Date.now()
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

      const userName = `${docRoot}/workhard_users/${input.uid}`
      const wsName = `${docRoot}/workhard_workspaces/${input.uid}`
      const payName = `${docRoot}/workhard_payments/${input.paymentIntentId}`
      const auditName = `${docRoot}/workhard_audit_logs/${randomUUID()}`

      const userFields: Record<string, FsValue> = {
        uid: { stringValue: input.uid },
        email: { stringValue: safeEmail },
        goldCoins: { integerValue: String(nextGold) },
        plan: { stringValue: nextPlan },
        goldExpiresAt:
          nextExpiry !== null
            ? { integerValue: String(Math.floor(nextExpiry)) }
            : { nullValue: null },
      }
      if (!userDoc) {
        userFields.nickname = { stringValue: currentNickname }
        userFields.blocked = { booleanValue: false }
        userFields.lastSeen = { integerValue: String(Date.now()) }
      }

      const writes: unknown[] = [
        {
          update: { name: userName, fields: userFields },
          ...(userDoc
            ? {
                updateMask: {
                  fieldPaths: [
                    'uid',
                    'email',
                    'goldCoins',
                    'plan',
                    'goldExpiresAt',
                  ],
                },
              }
            : {}),
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
        {
          update: {
            name: payName,
            fields: {
              paymentIntentId: { stringValue: input.paymentIntentId },
              uid: { stringValue: input.uid },
              email: { stringValue: safeEmail },
              productId: { stringValue: product.id },
              kind: { stringValue: product.kind },
              amountThb: { integerValue: String(Math.round(input.amountThb)) },
              status: { stringValue: 'fulfilled' },
            },
          },
          currentDocument: { exists: false },
          updateTransforms: [
            { fieldPath: 'fulfilledAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
        {
          update: {
            name: auditName,
            fields: {
              actorUid: { stringValue: input.uid },
              actorEmail: { stringValue: safeEmail },
              actorNickname: { stringValue: currentNickname },
              action: {
                stringValue:
                  product.kind === 'gold'
                    ? 'gold_adjusted'
                    : 'gold_member_granted',
              },
              detail: {
                stringValue: `PromptPay auto-fulfilled ${product.labelEn} (฿${input.amountThb}, PI: ${input.paymentIntentId})`,
              },
              createdAtMs: { integerValue: String(Date.now()) },
            },
          },
          updateTransforms: [
            { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]

      // Atomically sync workspace doc inside the same transaction if it exists
      if (wsDoc) {
        writes.push({
          update: {
            name: wsName,
            fields: {
              goldCoins: { integerValue: String(nextGold) },
              plan: { stringValue: nextPlan },
              goldExpiresAt:
                nextExpiry !== null
                  ? { integerValue: String(Math.floor(nextExpiry)) }
                  : { nullValue: null },
            },
          },
          updateMask: {
            fieldPaths: ['goldCoins', 'plan', 'goldExpiresAt'],
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        })
      }

      // 3. Commit atomically
      const commitResp = await fetch(`${dbBase}:commit`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ transaction, writes }),
      })
      if (!commitResp.ok) {
        const errText = await commitResp.text().catch(() => '')
        let fsErrorStatus = ''
        try {
          const parsedErr = JSON.parse(errText) as { error?: { status?: string } }
          fsErrorStatus = parsedErr.error?.status || ''
        } catch {
          // ignore
        }

        if (fsErrorStatus === 'ABORTED' && attempt < MAX_ATTEMPTS) {
          const backoffMs = 120 * attempt + Math.floor(Math.random() * 150)
          await new Promise((resolve) => setTimeout(resolve, backoffMs))
          continue
        }

        if (
          fsErrorStatus === 'ALREADY_EXISTS' ||
          fsErrorStatus === 'FAILED_PRECONDITION' ||
          errText.includes('ALREADY_EXISTS') ||
          errText.includes('FAILED_PRECONDITION')
        ) {
          const checkResp = await fetch(`${dbBase}/${payPath}`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null)
          if (checkResp?.ok) {
            const checkDoc = (await checkResp.json()) as FsDoc
            if (readStr(checkDoc.fields, 'status') === 'fulfilled') {
              const uResp = await fetch(`${dbBase}/${userPath}`, {
                headers: { Authorization: `Bearer ${token}` },
              }).catch(() => null)
              const uDoc = uResp?.ok ? ((await uResp.json()) as FsDoc) : null
              return {
                alreadyFulfilled: true,
                productId: product.id,
                goldCoins: Math.max(
                  0,
                  Math.floor(readNum(uDoc?.fields, 'goldCoins') ?? nextGold),
                ),
                goldExpiresAt: readNum(uDoc?.fields, 'goldExpiresAt'),
              }
            }
          }
        }

        throw new Error(
          `Firestore commit failed (${commitResp.status}): ${errText}`,
        )
      }

      // 4. Sync public plan badge ONLY (do NOT expose private goldExpiresAt in public email directory)
      if (product.kind === 'member' && safeEmail && !safeEmail.includes('/')) {
        const dirUrl = `${dbBase}/workhard_user_emails/${encodeURIComponent(safeEmail)}?updateMask.fieldPaths=plan&currentDocument.exists=true`
        await fetch(dirUrl, {
          method: 'PATCH',
          headers: authHeaders,
          body: JSON.stringify({
            fields: {
              plan: { stringValue: 'gold' },
            },
          }),
        }).catch(() => {})
      }

      return {
        alreadyFulfilled: false,
        productId: product.id,
        goldCoins: nextGold,
        goldExpiresAt: nextExpiry,
      }
    } catch (err) {
      await rollback()
      throw err
    }
  }

  throw new Error('Firestore transaction retries exhausted')
}

/**
 * Atomic clawback for Stripe `charge.refunded` and `charge.dispute.created` webhooks.
 * Deducts credited Gold or revokes granted Gold Member days at most once per PaymentIntent.
 */
export async function revokeRefundedPromptPayOrder(input: {
  paymentIntentId: string
  reason: 'refunded' | 'disputed'
}): Promise<{ revoked: boolean }> {
  if (!/^pi_[A-Za-z0-9_]+$/.test(input.paymentIntentId)) {
    return { revoked: false }
  }

  const { token, projectId } = await getGoogleAccessToken()
  const dbBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`
  const docRoot = `projects/${projectId}/databases/(default)/documents`
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }

  const payPath = `workhard_payments/${encodeURIComponent(input.paymentIntentId)}`
  const MAX_ATTEMPTS = 4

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

    const getDocInTx = async (relPath: string): Promise<FsDoc | null> => {
      const resp = await fetch(
        `${dbBase}/${relPath}?transaction=${encodeURIComponent(transaction)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      )
      if (resp.status === 404) return null
      if (!resp.ok) throw new Error(`getDoc failed (${resp.status})`)
      return (await resp.json()) as FsDoc
    }

    const rollback = async () => {
      await fetch(`${dbBase}:rollback`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ transaction }),
      }).catch(() => {})
    }

    try {
      const payDoc = await getDocInTx(payPath)
      if (!payDoc || readStr(payDoc.fields, 'status') !== 'fulfilled') {
        await rollback()
        return { revoked: false }
      }

      const uid = readStr(payDoc.fields, 'uid')
      const email = readStr(payDoc.fields, 'email').trim().toLowerCase()
      const productId = readStr(payDoc.fields, 'productId')
      const product = Object.prototype.hasOwnProperty.call(
        STORE_CATALOG,
        productId,
      )
        ? STORE_CATALOG[productId]
        : undefined
      if (!uid || !product) {
        await rollback()
        return { revoked: false }
      }

      const userPath = `workhard_users/${encodeURIComponent(uid)}`
      const wsPath = `workhard_workspaces/${encodeURIComponent(uid)}`
      const [userDoc, wsDoc] = await Promise.all([
        getDocInTx(userPath),
        getDocInTx(wsPath),
      ])

      const currentGold = Math.max(
        0,
        Math.floor(readNum(userDoc?.fields, 'goldCoins') ?? 0),
      )
      const currentExpiry = readNum(userDoc?.fields, 'goldExpiresAt')
      const nickname =
        readStr(userDoc?.fields, 'nickname') || email.split('@')[0] || 'User'

      let nextGold = currentGold
      let nextExpiry = currentExpiry
      let nextPlan: 'member' | 'gold' =
        readStr(userDoc?.fields, 'plan') === 'gold' &&
        currentExpiry !== null &&
        currentExpiry > Date.now()
          ? 'gold'
          : 'member'

      if (product.kind === 'gold') {
        nextGold = Math.max(0, currentGold - product.gold)
      } else {
        const reduced =
          currentExpiry !== null ? currentExpiry - product.days * 86_400_000 : 0
        if (reduced <= Date.now()) {
          nextExpiry = null
          nextPlan = 'member'
        } else {
          nextExpiry = reduced
          nextPlan = 'gold'
        }
      }

      const writes: unknown[] = [
        {
          update: {
            name: `${docRoot}/workhard_payments/${input.paymentIntentId}`,
            fields: {
              status: { stringValue: input.reason },
            },
          },
          updateMask: { fieldPaths: ['status'] },
          updateTransforms: [
            { fieldPath: 'revokedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
        {
          update: {
            name: `${docRoot}/workhard_audit_logs/${randomUUID()}`,
            fields: {
              actorUid: { stringValue: uid },
              actorEmail: { stringValue: email },
              actorNickname: { stringValue: nickname },
              action: {
                stringValue:
                  product.kind === 'gold'
                    ? 'gold_adjusted'
                    : 'gold_member_revoked',
              },
              detail: {
                stringValue: `Stripe ${input.reason}: clawed back ${product.labelEn} (PI: ${input.paymentIntentId})`,
              },
              createdAtMs: { integerValue: String(Date.now()) },
            },
          },
          updateTransforms: [
            { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]

      if (userDoc) {
        writes.push({
          update: {
            name: `${docRoot}/workhard_users/${uid}`,
            fields: {
              goldCoins: { integerValue: String(nextGold) },
              plan: { stringValue: nextPlan },
              goldExpiresAt:
                nextExpiry !== null
                  ? { integerValue: String(Math.floor(nextExpiry)) }
                  : { nullValue: null },
            },
          },
          updateMask: { fieldPaths: ['goldCoins', 'plan', 'goldExpiresAt'] },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        })
      }

      if (wsDoc) {
        writes.push({
          update: {
            name: `${docRoot}/workhard_workspaces/${uid}`,
            fields: {
              goldCoins: { integerValue: String(nextGold) },
              plan: { stringValue: nextPlan },
              goldExpiresAt:
                nextExpiry !== null
                  ? { integerValue: String(Math.floor(nextExpiry)) }
                  : { nullValue: null },
            },
          },
          updateMask: { fieldPaths: ['goldCoins', 'plan', 'goldExpiresAt'] },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        })
      }

      const commitResp = await fetch(`${dbBase}:commit`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ transaction, writes }),
      })

      if (commitResp.ok) {
        if (product.kind === 'member' && email && !email.includes('/')) {
          const dirUrl = `${dbBase}/workhard_user_emails/${encodeURIComponent(email)}?updateMask.fieldPaths=plan&currentDocument.exists=true`
          await fetch(dirUrl, {
            method: 'PATCH',
            headers: authHeaders,
            body: JSON.stringify({
              fields: { plan: { stringValue: nextPlan } },
            }),
          }).catch(() => {})
        }
        return { revoked: true }
      }

      const errText = await commitResp.text().catch(() => '')
      if (errText.includes('ABORTED') && attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 100 * attempt))
        continue
      }
      throw new Error(`Refund clawback commit failed (${commitResp.status})`)
    } catch (err) {
      await rollback()
      throw err
    }
  }

  return { revoked: false }
}
