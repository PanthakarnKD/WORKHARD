import {
  doc,
  getDocFromServer,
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
  return {
    uid: raw.uid,
    email: normalizeEmail(raw.email),
    nickname: raw.nickname,
    position: typeof raw.position === 'string' ? raw.position : '',
    status,
    gender: genderParsed.success ? genderParsed.data : 'male',
    outfit: outfitParsed.success ? outfitParsed.data : defaultOutfit,
    plan: raw.plan === 'gold' ? 'gold' : 'member',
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
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function lookupUserByEmail(
  email: string,
): Promise<DirectoryUser | null> {
  const normalized = normalizeEmail(email)
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return null
  }
  const snapshot = await getDocFromServer(
    doc(getWorkhardFirestore(), 'workhard_user_emails', normalized),
  )
  if (!snapshot.exists()) return null
  return parseDirectoryDoc(snapshot.data())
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
