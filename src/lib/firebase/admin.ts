import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { getWorkhardFirestore } from './firestore'
import { assertSafeId } from '../validation'

export const ADMIN_UID = 'mgAKByjIySNJNdk6qfOJVuzDPpd2'

export function isAdminUid(uid: string | null | undefined) {
  return Boolean(uid) && uid === ADMIN_UID
}

export type AdminUserRecord = {
  uid: string
  email: string
  nickname: string
  plan: 'member' | 'gold'
  goldExpiresAt: number | null
  blocked: boolean
  lastSeen: number
}

export const ONLINE_WINDOW_MS = 3 * 60 * 1000

export function isUserOnline(lastSeen: number, now = Date.now()) {
  return lastSeen > 0 && now - lastSeen <= ONLINE_WINDOW_MS
}

export function effectivePlan(
  record: Pick<AdminUserRecord, 'plan' | 'goldExpiresAt'>,
  now = Date.now(),
): 'member' | 'gold' {
  if (
    record.plan === 'gold' &&
    record.goldExpiresAt !== null &&
    record.goldExpiresAt > now
  ) {
    return 'gold'
  }
  return 'member'
}

export async function upsertOwnUserRecord(input: {
  uid: string
  email: string
  nickname: string
}) {
  const safeUid = assertSafeId(input.uid)
  const email = input.email.trim().toLowerCase()
  const nickname = input.nickname.trim().slice(0, 40) || email.split('@')[0]
  const ref = doc(getWorkhardFirestore(), 'workhard_users', safeUid)
  const existing = await getDocFromServer(ref)
  if (!existing.exists()) {
    await setDoc(ref, {
      uid: safeUid,
      email,
      nickname,
      plan: 'member',
      goldExpiresAt: null,
      blocked: false,
      lastSeen: Date.now(),
      updatedAt: serverTimestamp(),
    })
    return
  }
  await updateDoc(ref, {
    email,
    nickname,
    lastSeen: Date.now(),
    updatedAt: serverTimestamp(),
  })
}

export async function getOwnUserRecord(
  uid: string,
): Promise<AdminUserRecord | null> {
  const safeUid = assertSafeId(uid)
  const snapshot = await getDocFromServer(
    doc(getWorkhardFirestore(), 'workhard_users', safeUid),
  )
  if (!snapshot.exists()) return null
  return parseRecord(snapshot.id, snapshot.data())
}

function parseRecord(id: string, raw: Record<string, unknown>): AdminUserRecord {
  return {
    uid: typeof raw.uid === 'string' ? raw.uid : id,
    email: typeof raw.email === 'string' ? raw.email : '',
    nickname: typeof raw.nickname === 'string' ? raw.nickname : '',
    plan: raw.plan === 'gold' ? 'gold' : 'member',
    goldExpiresAt:
      typeof raw.goldExpiresAt === 'number' && Number.isFinite(raw.goldExpiresAt)
        ? raw.goldExpiresAt
        : null,
    blocked: raw.blocked === true,
    lastSeen:
      typeof raw.lastSeen === 'number' && Number.isFinite(raw.lastSeen)
        ? raw.lastSeen
        : 0,
  }
}

export async function listAllUsers(): Promise<AdminUserRecord[]> {
  const db = getWorkhardFirestore()
  const snapshot = await getDocsFromServer(
    query(collection(db, 'workhard_users'), orderBy('lastSeen', 'desc'), limit(500)),
  )
  return snapshot.docs.map((entry) => parseRecord(entry.id, entry.data()))
}

export async function setUserBlocked(uid: string, blocked: boolean) {
  const safeUid = assertSafeId(uid)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_users', safeUid), {
    blocked,
    updatedAt: serverTimestamp(),
  })
}

export async function grantGoldDays(
  uid: string,
  days: 30 | 60 | 90 | 365,
  currentExpiry: number | null,
) {
  const safeUid = assertSafeId(uid)
  const now = Date.now()
  const base =
    currentExpiry !== null && currentExpiry > now ? currentExpiry : now
  const nextExpiry = base + days * 86400000
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_users', safeUid), {
    plan: 'gold',
    goldExpiresAt: nextExpiry,
    updatedAt: serverTimestamp(),
  })
  return nextExpiry
}

export async function revokeGold(uid: string) {
  const safeUid = assertSafeId(uid)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_users', safeUid), {
    plan: 'member',
    goldExpiresAt: null,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteUserFromDatabase(uid: string, email: string) {
  const safeUid = assertSafeId(uid)
  const db = getWorkhardFirestore()
  const batch = writeBatch(db)
  batch.delete(doc(db, 'workhard_users', safeUid))
  batch.delete(doc(db, 'workhard_workspaces', safeUid))
  const normalizedEmail = email.trim().toLowerCase()
  if (normalizedEmail) {
    batch.delete(doc(db, 'workhard_user_emails', normalizedEmail))
  }
  await batch.commit()
}
