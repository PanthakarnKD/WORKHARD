import {
  collection,
  doc,
  getCountFromServer,
  getDocFromServer,
  getDocsFromServer,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore'
import { getWorkhardFirestore } from './firestore'
import { assertSafeId } from '../validation'
import { logAuditEvent } from './auditLogs'
import { TERMS_VERSION } from '../legalConfig'
import {
  ADMIN_UID,
  ONLINE_WINDOW_MS,
  effectivePlan,
  isAdminUid,
  isUserOnline,
} from '../accountHelpers'

export { ADMIN_UID, ONLINE_WINDOW_MS, effectivePlan, isAdminUid, isUserOnline }

export type AdminUserRecord = {
  uid: string
  email: string
  nickname: string
  plan: 'member' | 'gold'
  goldExpiresAt: number | null
  goldCoins: number
  loginStreak: number
  lastDailyClaimDate: string
  blocked: boolean
  lastSeen: number
}

export async function upsertOwnUserRecord(input: {
  uid: string
  email: string
  nickname: string
  goldCoins?: number
}) {
  const safeUid = assertSafeId(input.uid)
  const email = input.email.trim().toLowerCase()
  const nickname = input.nickname.trim().slice(0, 40) || email.split('@')[0]
  const ref = doc(getWorkhardFirestore(), 'workhard_users', safeUid)
  // Lean write: attempt direct update (0 reads) and only create if doc doesn't exist yet.
  try {
    await updateDoc(ref, {
      email,
      nickname,
      ...(typeof input.goldCoins === 'number'
        ? { goldCoins: Math.max(0, Math.floor(input.goldCoins)) }
        : {}),
      lastSeen: Date.now(),
      updatedAt: serverTimestamp(),
    })
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : ''
    // Do NOT retry setDoc on permission-denied (e.g. 30s heartbeat cooldown); only create on not-found!
    if (code === 'permission-denied') return
    if (code !== 'not-found') throw err
    let termsAcceptedAt = Date.now()
    let termsVersion: string = TERMS_VERSION
    try {
      const saved = localStorage.getItem('workhard-terms-accepted')
      if (saved) {
        const parsed = JSON.parse(saved) as { at?: unknown; version?: unknown }
        if (typeof parsed.at === 'number' && Number.isFinite(parsed.at)) {
          termsAcceptedAt = parsed.at
        }
        if (typeof parsed.version === 'string' && parsed.version) {
          termsVersion = parsed.version
        }
      }
    } catch {
      // ignore storage errors
    }
    await setDoc(ref, {
      uid: safeUid,
      email,
      nickname,
      plan: 'member',
      goldExpiresAt: null,
      goldCoins: 0,
      loginStreak: 0,
      blocked: false,
      termsAcceptedAt,
      termsVersion,
      lastSeen: Date.now(),
      updatedAt: serverTimestamp(),
    })
    void logAuditEvent({
      actorUid: safeUid,
      actorEmail: email,
      actorNickname: nickname,
      action: 'account_created',
      detail: `New account registered (${email})`,
    })
  }
}

export function subscribeOwnUserRecord(
  uid: string,
  onChange: (record: AdminUserRecord | null) => void,
): Unsubscribe {
  const safeUid = assertSafeId(uid)
  return onSnapshot(
    doc(getWorkhardFirestore(), 'workhard_users', safeUid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onChange(null)
        return
      }
      onChange(parseRecord(snapshot.id, snapshot.data()))
    },
    () => {},
  )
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
    goldCoins:
      typeof raw.goldCoins === 'number' && Number.isFinite(raw.goldCoins)
        ? Math.max(0, Math.floor(raw.goldCoins))
        : 0,
    loginStreak:
      typeof raw.loginStreak === 'number' && Number.isFinite(raw.loginStreak)
        ? Math.max(0, Math.floor(raw.loginStreak))
        : 0,
    lastDailyClaimDate:
      typeof raw.lastDailyClaimDate === 'string' ? raw.lastDailyClaimDate : '',
    blocked: raw.blocked === true,
    lastSeen:
      typeof raw.lastSeen === 'number' && Number.isFinite(raw.lastSeen)
        ? raw.lastSeen
        : 0,
  }
}

export async function claimDailyLoginAtomic(input: {
  uid: string
  email: string
  nickname: string
  today: string
  yesterday: string
  fallbackGold: number
  fallbackStreak: number
}): Promise<{
  claimed: boolean
  coins: 5 | 30 | 0
  streak: number
  goldCoins: number
  lastDailyClaimDate: string
}> {
  const safeUid = assertSafeId(input.uid)
  const db = getWorkhardFirestore()
  const userRef = doc(db, 'workhard_users', safeUid)
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef)
    const raw = snap.exists() ? snap.data() : null
    const serverDate =
      typeof raw?.lastDailyClaimDate === 'string' ? raw.lastDailyClaimDate : ''
    const serverStreak =
      typeof raw?.loginStreak === 'number' && Number.isFinite(raw.loginStreak)
        ? Math.max(0, Math.floor(raw.loginStreak))
        : input.fallbackStreak
    const serverGold =
      typeof raw?.goldCoins === 'number' && Number.isFinite(raw.goldCoins)
        ? Math.max(0, Math.floor(raw.goldCoins))
        : Math.max(0, Math.floor(input.fallbackGold))

    if (serverDate === input.today) {
      return {
        claimed: false,
        coins: 0,
        streak: serverStreak,
        goldCoins: serverGold,
        lastDailyClaimDate: serverDate,
      }
    }

    const nextStreak = serverDate === input.yesterday ? serverStreak + 1 : 1
    const coins: 5 | 30 = nextStreak % 7 === 0 ? 30 : 5
    const nextGold = Math.min(1_000_000, serverGold + coins)
    const email = input.email.trim().toLowerCase()
    const nickname = input.nickname.trim().slice(0, 40) || email.split('@')[0]

    if (!snap.exists()) {
      tx.set(userRef, {
        uid: safeUid,
        email,
        nickname,
        plan: 'member',
        goldExpiresAt: null,
        goldCoins: 0,
        loginStreak: 0,
        blocked: false,
        lastSeen: Date.now(),
        updatedAt: serverTimestamp(),
      })
      return {
        claimed: false,
        coins: 0,
        streak: 0,
        goldCoins: 0,
        lastDailyClaimDate: '',
      }
    } else {
      tx.update(userRef, {
        goldCoins: nextGold,
        loginStreak: nextStreak,
        lastDailyClaimDate: input.today,
        lastDailyClaimAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    }
    return {
      claimed: true,
      coins,
      streak: nextStreak,
      goldCoins: nextGold,
      lastDailyClaimDate: input.today,
    }
  })
}

export async function listAllUsers(): Promise<AdminUserRecord[]> {
  const db = getWorkhardFirestore()
  const snapshot = await getDocsFromServer(
    query(collection(db, 'workhard_users'), limit(200)),
  )
  return snapshot.docs
    .map((entry) => parseRecord(entry.id, entry.data()))
    .sort((a, b) => b.lastSeen - a.lastSeen)
}

/**
 * Admin-only bounded backfill (capped at 250 directory entries per click so it never
 * triggers an unbounded full-collection read explosion at 10K+ users).
 */
export async function syncMissingUsersFromDirectory(): Promise<number> {
  const db = getWorkhardFirestore()
  const dirSnap = await getDocsFromServer(
    query(collection(db, 'workhard_user_emails'), limit(250)),
  )
  const batch = writeBatch(db)
  let created = 0
  for (const entry of dirSnap.docs) {
    const raw = entry.data()
    const uid = typeof raw.uid === 'string' ? raw.uid.trim() : ''
    const email =
      typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : entry.id
    if (!uid) continue
    const userSnap = await getDocFromServer(doc(db, 'workhard_users', uid))
    if (userSnap.exists()) continue
    const nickname =
      typeof raw.nickname === 'string' && raw.nickname.trim()
        ? raw.nickname.trim().slice(0, 40)
        : email.split('@')[0] || 'User'
    const lastSeen =
      typeof raw.lastSeen === 'number' && Number.isFinite(raw.lastSeen)
        ? raw.lastSeen
        : Date.now()
    batch.set(doc(db, 'workhard_users', uid), {
      uid,
      email,
      nickname,
      plan: 'member',
      goldExpiresAt: null,
      goldCoins: 0,
      loginStreak: 0,
      blocked: false,
      lastSeen,
      updatedAt: serverTimestamp(),
    })
    created += 1
    if (created >= 250) break
  }
  if (created > 0) {
    await batch.commit()
  }
  return created
}

export async function listUsersPage(
  pageSize = 50,
  cursor?: QueryDocumentSnapshot,
): Promise<{
  items: AdminUserRecord[]
  cursor: QueryDocumentSnapshot | undefined
  hasMore: boolean
}> {
  const db = getWorkhardFirestore()
  // Do NOT use orderBy('lastSeen') in the Firestore query because Firestore omits
  // documents missing that field. Fetch a bounded page and sort client-side instead.
  const q = query(
    collection(db, 'workhard_users'),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(pageSize),
  )
  const snapshot = await getDocsFromServer(q)
  return {
    items: snapshot.docs
      .map((entry) => parseRecord(entry.id, entry.data()))
      .sort((a, b) => b.lastSeen - a.lastSeen),
    cursor: snapshot.docs.at(-1),
    hasMore: snapshot.docs.length === pageSize,
  }
}

export async function getTotalUsersCount(): Promise<number> {
  const db = getWorkhardFirestore()
  const snap = await getCountFromServer(collection(db, 'workhard_users'))
  return snap.data().count
}

export async function getAdminStatsCounts(): Promise<{
  total: number
  gold: number
  blocked: number
}> {
  const db = getWorkhardFirestore()
  const usersCol = collection(db, 'workhard_users')
  const [totalSnap, goldSnap, blockedSnap] = await Promise.all([
    getCountFromServer(usersCol),
    getCountFromServer(
      query(
        usersCol,
        where('plan', '==', 'gold'),
        where('goldExpiresAt', '>', Date.now()),
      ),
    ).catch(() => getCountFromServer(query(usersCol, where('plan', '==', 'gold')))),
    getCountFromServer(query(usersCol, where('blocked', '==', true))),
  ])
  return {
    total: totalSnap.data().count,
    gold: goldSnap.data().count,
    blocked: blockedSnap.data().count,
  }
}

/**
 * O(1) direct email lookup (2 Firestore reads even at 1,000,000 users!) via
 * `workhard_user_emails/{email}` -> `workhard_users/{uid}`, with fallback to indexed query.
 */
export async function searchUsersByEmailServer(
  email: string,
): Promise<AdminUserRecord[]> {
  const normalized = email.trim().toLowerCase()
  if (!normalized) return []
  const db = getWorkhardFirestore()
  try {
    const dirSnap = await getDocFromServer(
      doc(db, 'workhard_user_emails', normalized),
    )
    if (dirSnap.exists()) {
      const uid =
        typeof dirSnap.data().uid === 'string' ? dirSnap.data().uid.trim() : ''
      if (uid) {
        const userSnap = await getDocFromServer(doc(db, 'workhard_users', uid))
        if (userSnap.exists()) {
          return [parseRecord(userSnap.id, userSnap.data())]
        }
      }
    }
  } catch {
    // Fall through to indexed query fallback
  }
  const snap = await getDocsFromServer(
    query(
      collection(db, 'workhard_users'),
      where('email', '==', normalized),
      limit(10),
    ),
  )
  return snap.docs.map((entry) => parseRecord(entry.id, entry.data()))
}

export async function setUserBlocked(
  uid: string,
  blocked: boolean,
  targetEmail = '',
) {
  const safeUid = assertSafeId(uid)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_users', safeUid), {
    blocked,
    updatedAt: serverTimestamp(),
  })
  void logAuditEvent({
    actorUid: ADMIN_UID,
    actorEmail: targetEmail || safeUid,
    action: 'user_blocked',
    detail: blocked
      ? `Admin blocked user ${targetEmail || safeUid}`
      : `Admin unblocked user ${targetEmail || safeUid}`,
  })
}

export async function grantGoldDays(
  uid: string,
  days: number,
  currentExpiry: number | null,
  targetEmail = '',
) {
  return adjustGoldDays(uid, 'add', days, currentExpiry, targetEmail)
}

export async function adjustGoldDays(
  uid: string,
  mode: 'add' | 'subtract',
  days: number,
  currentExpiry: number | null,
  targetEmail = '',
): Promise<{ plan: 'member' | 'gold'; goldExpiresAt: number | null }> {
  const safeUid = assertSafeId(uid)
  const cleanDays = Math.max(1, Math.min(3650, Math.floor(days)))
  const db = getWorkhardFirestore()
  const now = Date.now()
  const normEmail = targetEmail.trim().toLowerCase()

  let nextPlan: 'member' | 'gold'
  let nextExpiry: number | null

  if (mode === 'add') {
    const base =
      currentExpiry !== null && currentExpiry > now ? currentExpiry : now
    nextExpiry = base + cleanDays * 86_400_000
    nextPlan = 'gold'
  } else {
    const base =
      currentExpiry !== null && currentExpiry > now ? currentExpiry : now
    const reduced = base - cleanDays * 86_400_000
    if (reduced <= now) {
      nextPlan = 'member'
      nextExpiry = null
    } else {
      nextPlan = 'gold'
      nextExpiry = reduced
    }
  }

  await updateDoc(doc(db, 'workhard_users', safeUid), {
    plan: nextPlan,
    goldExpiresAt: nextExpiry,
    updatedAt: serverTimestamp(),
  })
  if (normEmail && !normEmail.includes('/')) {
    try {
      const dirRef = doc(db, 'workhard_user_emails', normEmail)
      const dirSnap = await getDocFromServer(dirRef)
      if (dirSnap.exists() && dirSnap.data()?.uid === safeUid) {
        await updateDoc(dirRef, {
          plan: nextPlan,
          updatedAt: serverTimestamp(),
        })
      }
    } catch {
      // Directory doc may not exist yet if user never published profile.
    }
  }
  void logAuditEvent({
    actorUid: ADMIN_UID,
    actorEmail: normEmail || safeUid,
    action: nextPlan === 'gold' ? 'gold_member_granted' : 'gold_member_revoked',
    detail:
      mode === 'add'
        ? `Admin added +${cleanDays} days Gold Member to ${normEmail || safeUid}`
        : `Admin subtracted -${cleanDays} days Gold Member from ${normEmail || safeUid}`,
  })
  return { plan: nextPlan, goldExpiresAt: nextExpiry }
}

export async function revokeGold(uid: string, targetEmail = '') {
  const safeUid = assertSafeId(uid)
  const db = getWorkhardFirestore()
  await updateDoc(doc(db, 'workhard_users', safeUid), {
    plan: 'member',
    goldExpiresAt: null,
    updatedAt: serverTimestamp(),
  })
  const normEmail = targetEmail.trim().toLowerCase()
  if (normEmail && !normEmail.includes('/')) {
    try {
      const dirRef = doc(db, 'workhard_user_emails', normEmail)
      const dirSnap = await getDocFromServer(dirRef)
      if (dirSnap.exists() && dirSnap.data()?.uid === safeUid) {
        await updateDoc(dirRef, {
          plan: 'member',
          updatedAt: serverTimestamp(),
        })
      }
    } catch {
      // Directory doc may not exist yet.
    }
  }
  void logAuditEvent({
    actorUid: ADMIN_UID,
    actorEmail: normEmail || safeUid,
    action: 'gold_member_revoked',
    detail: `Admin revoked Gold Member from ${normEmail || safeUid}`,
  })
}

export async function adjustUserGold(input: {
  uid: string
  targetEmail: string
  currentGold: number
  mode: 'add' | 'subtract' | 'set'
  amount: number
}) {
  const safeUid = assertSafeId(input.uid)
  const cleanAmount = Math.max(0, Math.min(1_000_000, Math.floor(input.amount)))
  const db = getWorkhardFirestore()
  const userRef = doc(db, 'workhard_users', safeUid)
  // Atomic transaction so Admin adjustment never overwrites concurrent user purchases/payments
  const { prevGold, nextGold } = await runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef)
    const raw = snap.exists() ? snap.data() : null
    const serverGold =
      typeof raw?.goldCoins === 'number' && Number.isFinite(raw.goldCoins)
        ? Math.max(0, Math.floor(raw.goldCoins))
        : Math.max(0, Math.floor(input.currentGold))
    const computed =
      input.mode === 'add'
        ? Math.min(1_000_000, serverGold + cleanAmount)
        : input.mode === 'subtract'
          ? Math.max(0, serverGold - cleanAmount)
          : cleanAmount
    tx.update(userRef, {
      goldCoins: computed,
      updatedAt: serverTimestamp(),
    })
    return { prevGold: serverGold, nextGold: computed }
  })
  try {
    await updateDoc(doc(db, 'workhard_workspaces', safeUid), {
      goldCoins: nextGold,
      updatedAt: serverTimestamp(),
    })
  } catch {
    // Workspace doc may not exist yet if user hasn't opened app; workhard_users holds the balance.
  }
  const opLabel =
    input.mode === 'add'
      ? `+${cleanAmount}`
      : input.mode === 'subtract'
        ? `-${cleanAmount}`
        : `=${cleanAmount}`
  void logAuditEvent({
    actorUid: ADMIN_UID,
    actorEmail: input.targetEmail || safeUid,
    action: 'gold_adjusted',
    detail: `Admin adjusted Gold (${opLabel}) for ${input.targetEmail || safeUid}: ${prevGold} -> ${nextGold}`,
  })
  return nextGold
}

export async function deleteUserFromDatabase(uid: string, email: string) {
  const safeUid = assertSafeId(uid)
  const db = getWorkhardFirestore()
  const batch = writeBatch(db)
  batch.delete(doc(db, 'workhard_users', safeUid))
  batch.delete(doc(db, 'workhard_workspaces', safeUid))
  const normalizedEmail = email.trim().toLowerCase()
  if (normalizedEmail && !normalizedEmail.includes('/')) {
    try {
      const dirRef = doc(db, 'workhard_user_emails', normalizedEmail)
      const dirSnap = await getDocFromServer(dirRef)
      if (dirSnap.exists() && dirSnap.data()?.uid === safeUid) {
        batch.delete(dirRef)
      }
    } catch {
      // Skip unverified directory entry
    }
  }
  await batch.commit()
  void logAuditEvent({
    actorUid: ADMIN_UID,
    actorEmail: normalizedEmail || safeUid,
    action: 'user_deleted',
    detail: `Admin deleted user data for ${normalizedEmail || safeUid}`,
  })
}
