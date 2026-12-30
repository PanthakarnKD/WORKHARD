import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import { getWorkhardFirestore } from './firestore'
import {
  defaultOutfit,
  genderSchema,
  outfitSchema,
  workStatusSchema,
  type CharacterGender,
  type Outfit,
  type WorkStatus,
} from '../../characterStyle'

export type DirectoryStatus = {
  value: WorkStatus
  date: string
}

export type DirectoryUser = {
  uid: string
  email: string
  nickname: string
  position?: string
  status?: DirectoryStatus | null
  gender?: CharacterGender
  outfit?: Outfit
  plan?: 'member' | 'gold'
  leaveDays?: Record<string, string>
  lastSeen?: number
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

function parseDirectoryDoc(raw: Record<string, unknown>): DirectoryUser | null {
  if (
    typeof raw.uid !== 'string' ||
    typeof raw.email !== 'string' ||
    typeof raw.nickname !== 'string'
  ) {
    return null
  }
  let status: DirectoryStatus | null = null
  if (
    raw.status &&
    typeof raw.status === 'object' &&
    typeof (raw.status as { date?: unknown }).date === 'string'
  ) {
    const parsed = workStatusSchema.safeParse(
      (raw.status as { value?: unknown }).value,
    )
    if (parsed.success) {
      status = {
        value: parsed.data,
        date: (raw.status as { date: string }).date,
      }
    }
  }
  const genderParsed = genderSchema.safeParse(raw.gender)
  const outfitParsed = outfitSchema.safeParse(raw.outfit)
  const leaveDays: Record<string, string> = {}
  if (raw.leaveDays && typeof raw.leaveDays === 'object') {
    for (const [dateKey, reason] of Object.entries(
      raw.leaveDays as Record<string, unknown>,
    )) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey) && typeof reason === 'string') {
        leaveDays[dateKey] = reason.slice(0, 60)
      }
    }
  }
  return {
    uid: raw.uid,
    email: normalizeEmail(raw.email),
    nickname: raw.nickname,
    position: typeof raw.position === 'string' ? raw.position : '',
    status,
    gender: genderParsed.success ? genderParsed.data : 'male',
    outfit: outfitParsed.success ? outfitParsed.data : defaultOutfit,
    plan: raw.plan === 'gold' ? 'gold' : 'member',
    leaveDays,
    lastSeen:
      typeof raw.lastSeen === 'number' && Number.isFinite(raw.lastSeen)
        ? raw.lastSeen
        : 0,
  }
}

export async function publishUserProfile(profile: DirectoryUser) {
  const email = normalizeEmail(profile.email)
  if (!email || !profile.uid) return
  const nickname = profile.nickname.trim().slice(0, 40)
  await setDoc(
    doc(getWorkhardFirestore(), 'workhard_user_emails', email),
    {
      uid: profile.uid,
      email,
      nickname: nickname || email.split('@')[0],
      ...(profile.position !== undefined
        ? { position: profile.position.trim().slice(0, 60) }
        : {}),
      ...(profile.status !== undefined ? { status: profile.status } : {}),
      ...(profile.gender ? { gender: profile.gender } : {}),
      ...(profile.outfit ? { outfit: profile.outfit } : {}),
      ...(profile.plan ? { plan: profile.plan } : {}),
      ...(profile.leaveDays !== undefined
        ? { leaveDays: profile.leaveDays }
        : {}),
      ...(profile.lastSeen !== undefined ? { lastSeen: profile.lastSeen } : {}),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

const PROFILE_CACHE_TTL_MS = 10 * 60 * 1000
const profileMemoryCache = new Map<
  string,
  { value: DirectoryUser | null; expiresAt: number }
>()

export function clearProfileMemoryCache() {
  profileMemoryCache.clear()
}

export async function lookupUserByEmail(
  email: string,
  options?: { forceFresh?: boolean },
): Promise<DirectoryUser | null> {
  const normalized = normalizeEmail(email)
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return null
  }
  const now = Date.now()
  if (!options?.forceFresh) {
    const cached = profileMemoryCache.get(normalized)
    if (cached && cached.expiresAt > now) {
      return cached.value
    }
  }
  const snapshot = await getDoc(
    doc(getWorkhardFirestore(), 'workhard_user_emails', normalized),
  )
  const parsed = snapshot.exists() ? parseDirectoryDoc(snapshot.data()) : null
  profileMemoryCache.set(normalized, {
    value: parsed,
    expiresAt: now + PROFILE_CACHE_TTL_MS,
  })
  return parsed
}

export function subscribeUserByEmail(
  email: string,
  onChange: (user: DirectoryUser | null) => void,
): Unsubscribe {
  const normalized = normalizeEmail(email)
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    onChange(null)
    return () => {}
  }
  return onSnapshot(
    doc(getWorkhardFirestore(), 'workhard_user_emails', normalized),
    (snapshot) => {
      onChange(snapshot.exists() ? parseDirectoryDoc(snapshot.data()) : null)
    },
    () => onChange(null),
  )
}
