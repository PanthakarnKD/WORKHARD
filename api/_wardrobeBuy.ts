import { randomUUID } from 'node:crypto'
import { getGoogleAccessToken } from './_firebaseAdmin.js'
import { wardrobeCatalog } from '../src/characterStyle.js'

const STARTER_OWNED_ITEMS = [
  'top:0',
  'top:1',
  'top:10',
  'top:16',
  'bottom:0',
  'bottom:1',
  'bottom:10',
  'bottom:16',
  'shoes:0',
  'shoes:6',
  'shoes:12',
] as const

const STARTER_SET = new Set<string>(STARTER_OWNED_ITEMS)
const CATALOG_BY_KEY = new Map(wardrobeCatalog.map((item) => [item.key, item]))

type FsValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { arrayValue: { values?: FsValue[] } }

type FsDoc = {
  name?: string
  fields?: Record<string, FsValue>
}

function readStr(fields: Record<string, FsValue> | undefined, key: string): string {
  const v = fields?.[key]
  return v && 'stringValue' in v ? v.stringValue : ''
}

function readBool(fields: Record<string, FsValue> | undefined, key: string): boolean {
  const v = fields?.[key]
  return Boolean(v && 'booleanValue' in v && v.booleanValue === true)
}

function readNum(fields: Record<string, FsValue> | undefined, key: string): number {
  const v = fields?.[key]
  if (!v) return 0
  if ('integerValue' in v) {
    const n = Number(v.integerValue)
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0
  }
  if ('doubleValue' in v) {
    return Number.isFinite(v.doubleValue)
      ? Math.max(0, Math.floor(v.doubleValue))
      : 0
  }
  return 0
}

function readStringArray(
  fields: Record<string, FsValue> | undefined,
  key: string,
): string[] {
  const v = fields?.[key]
  if (!v || !('arrayValue' in v) || !Array.isArray(v.arrayValue.values)) {
    return []
  }
  const out: string[] = []
  for (const entry of v.arrayValue.values) {
    if ('stringValue' in entry && typeof entry.stringValue === 'string') {
      out.push(entry.stringValue)
    }
  }
  return out
}

export type WardrobeBuyResult =
  | {
      ok: true
      alreadyOwned: boolean
      itemKey: string
      pricePaid: number
      goldCoins: number
      ownedItems: string[]
    }
  | {
      ok: false
      code:
        | 'INVALID_ITEM'
        | 'GOLD_ONLY_ITEM'
        | 'USER_BLOCKED'
        | 'INSUFFICIENT_GOLD'
        | 'WORKSPACE_NOT_READY'
      goldCoins?: number
      ownedItems?: string[]
    }

/**
 * Server-authoritative atomic wardrobe purchase via Cloud Firestore REST Transaction.
 * Verifies price strictly from the server catalog, deducts `workhard_users/{uid}.goldCoins`,
 * appends `itemKey` to `workhard_workspaces/{uid}.ownedItems`, and writes an immutable audit log
 * in a SINGLE atomic commit so clients can NEVER forge owned items or bypass Gold deduction.
 */
export async function purchaseWardrobeItemOnServer(input: {
  uid: string
  email: string
  itemKey: string
}): Promise<WardrobeBuyResult> {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(input.uid)) {
    throw new Error('Invalid uid')
  }

  const itemKey = input.itemKey.trim()
  const item = CATALOG_BY_KEY.get(itemKey)
  if (!item) {
    return { ok: false, code: 'INVALID_ITEM' }
  }
  if (item.goldOnly) {
    return { ok: false, code: 'GOLD_ONLY_ITEM' }
  }

  const { token, projectId } = await getGoogleAccessToken()
  const dbBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`
  const docRoot = `projects/${projectId}/databases/(default)/documents`
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }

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
      const [userDoc, wsDoc] = await Promise.all([
        getDocInTx(userPath),
        getDocInTx(wsPath),
      ])

      if (!userDoc) {
        await rollback()
        return { ok: false, code: 'INSUFFICIENT_GOLD', goldCoins: 0 }
      }

      if (!wsDoc) {
        await rollback()
        return { ok: false, code: 'WORKSPACE_NOT_READY' }
      }

      if (readBool(userDoc.fields, 'blocked')) {
        await rollback()
        return { ok: false, code: 'USER_BLOCKED' }
      }

      const currentGold = readNum(userDoc?.fields, 'goldCoins')
      const safeEmail = readStr(userDoc?.fields, 'email') || normEmail
      const currentNickname =
        readStr(userDoc?.fields, 'nickname') || safeEmail.split('@')[0] || 'User'

      const existingOwned = Array.from(
        new Set([
          ...readStringArray(wsDoc?.fields, 'ownedItems'),
          ...STARTER_OWNED_ITEMS,
        ]),
      )

      if (STARTER_SET.has(itemKey) || existingOwned.includes(itemKey)) {
        await rollback()
        return {
          ok: true,
          alreadyOwned: true,
          itemKey,
          pricePaid: 0,
          goldCoins: currentGold,
          ownedItems: existingOwned,
        }
      }

      if (currentGold < item.price) {
        await rollback()
        return {
          ok: false,
          code: 'INSUFFICIENT_GOLD',
          goldCoins: currentGold,
          ownedItems: existingOwned,
        }
      }

      const nextGold = currentGold - item.price
      const nextOwned = [...existingOwned, itemKey]

      const userName = `${docRoot}/workhard_users/${input.uid}`
      const wsName = `${docRoot}/workhard_workspaces/${input.uid}`
      const auditName = `${docRoot}/workhard_audit_logs/${randomUUID()}`

      const ownedArrayValue: FsValue = {
        arrayValue: {
          values: nextOwned.map((k) => ({ stringValue: k })),
        },
      }

      const writes: unknown[] = [
        {
          update: {
            name: userName,
            fields: {
              goldCoins: { integerValue: String(nextGold) },
            },
          },
          updateMask: { fieldPaths: ['goldCoins'] },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
        ...(wsDoc
          ? [
              {
                update: {
                  name: wsName,
                  fields: {
                    goldCoins: { integerValue: String(nextGold) },
                    ownedItems: ownedArrayValue,
                  },
                },
                updateMask: { fieldPaths: ['goldCoins', 'ownedItems'] },
                updateTransforms: [
                  { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
                ],
              },
            ]
          : []),
        {
          update: {
            name: auditName,
            fields: {
              actorUid: { stringValue: input.uid },
              actorEmail: { stringValue: safeEmail },
              actorNickname: { stringValue: currentNickname },
              action: { stringValue: 'wardrobe_purchased' },
              detail: {
                stringValue: `Bought ${item.name[0]} (${itemKey}) for ${item.price} Gold (server-verified)`,
              },
              createdAtMs: { integerValue: String(Date.now()) },
            },
          },
          updateTransforms: [
            { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ]

      const commitResp = await fetch(`${dbBase}:commit`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ transaction, writes }),
      })

      if (!commitResp.ok) {
        const errText = await commitResp.text().catch(() => '')
        let fsStatus = ''
        try {
          const parsed = JSON.parse(errText) as { error?: { status?: string } }
          fsStatus = parsed.error?.status || ''
        } catch {
          // ignore
        }
        if (fsStatus === 'ABORTED' && attempt < MAX_ATTEMPTS) {
          const backoffMs = 100 * attempt + Math.floor(Math.random() * 140)
          await new Promise((resolve) => setTimeout(resolve, backoffMs))
          continue
        }
        throw new Error(`Firestore commit failed (${commitResp.status}): ${errText}`)
      }

      return {
        ok: true,
        alreadyOwned: false,
        itemKey,
        pricePaid: item.price,
        goldCoins: nextGold,
        ownedItems: nextOwned,
      }
    } catch (err) {
      await rollback()
      throw err
    }
  }

  throw new Error('Transaction contention retry limit exceeded')
}
