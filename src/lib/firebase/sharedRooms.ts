import {
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore'
import { getWorkhardFirestore } from './firestore'
import { assertSafeId } from '../validation'
import { roomSceneSchema, type RoomScene } from '../../roomScene'

export type SharedRoomMember = {
  uid: string
  email: string
  nickname: string
}

export type SharedRoomDoc = {
  id: string
  ownerUid: string
  ownerEmail: string
  ownerNickname: string
  name: string
  description: string
  tier: 'office' | 'premium'
  memberUids: string[]
  members: Record<string, SharedRoomMember>
  scene: RoomScene
}

function parseSharedRoom(
  id: string,
  raw: Record<string, unknown>,
): SharedRoomDoc | null {
  if (typeof raw.ownerUid !== 'string' || typeof raw.name !== 'string') {
    return null
  }
  const sceneParsed = roomSceneSchema.safeParse(raw.scene)
  if (!sceneParsed.success) return null
  const memberUids = Array.isArray(raw.memberUids)
    ? raw.memberUids.filter((v): v is string => typeof v === 'string')
    : [raw.ownerUid]
  const members: Record<string, SharedRoomMember> = {}
  if (raw.members && typeof raw.members === 'object') {
    for (const [k, v] of Object.entries(raw.members as Record<string, unknown>)) {
      if (v && typeof v === 'object') {
        const entry = v as Record<string, unknown>
        members[k] = {
          uid: typeof entry.uid === 'string' ? entry.uid : k,
          email: typeof entry.email === 'string' ? entry.email : '',
          nickname: typeof entry.nickname === 'string' ? entry.nickname : '',
        }
      }
    }
  }
  return {
    id,
    ownerUid: raw.ownerUid,
    ownerEmail: typeof raw.ownerEmail === 'string' ? raw.ownerEmail : '',
    ownerNickname:
      typeof raw.ownerNickname === 'string' ? raw.ownerNickname : '',
    name: raw.name,
    description: typeof raw.description === 'string' ? raw.description : '',
    tier: raw.tier === 'premium' ? 'premium' : 'office',
    memberUids,
    members,
    scene: sceneParsed.data,
  }
}

export async function publishSharedRoom(input: {
  id: string
  name: string
  description: string
  tier: 'office' | 'premium'
  ownerUid: string
  ownerEmail: string
  ownerNickname: string
  extraMembers?: SharedRoomMember[]
  scene: RoomScene
}) {
  const roomId = assertSafeId(input.id)
  const ownerUid = assertSafeId(input.ownerUid)
  const members: Record<string, SharedRoomMember> = {
    [ownerUid]: {
      uid: ownerUid,
      email: input.ownerEmail.trim().toLowerCase(),
      nickname: input.ownerNickname.trim().slice(0, 40) || input.ownerEmail,
    },
  }
  const uidSet = new Set<string>([ownerUid])
  for (const m of input.extraMembers ?? []) {
    if (!m.uid) continue
    uidSet.add(m.uid)
    members[m.uid] = {
      uid: m.uid,
      email: m.email.trim().toLowerCase(),
      nickname: m.nickname.trim().slice(0, 40) || m.email,
    }
  }
  await setDoc(
    doc(getWorkhardFirestore(), 'workhard_rooms', roomId),
    {
      id: roomId,
      ownerUid,
      ownerEmail: input.ownerEmail.trim().toLowerCase(),
      ownerNickname: input.ownerNickname.trim().slice(0, 40) || input.ownerEmail,
      name: input.name.trim().slice(0, 100),
      description: input.description.trim().slice(0, 240),
      tier: input.tier === 'premium' ? 'premium' : 'office',
      memberUids: [...uidSet],
      members,
      scene: input.scene,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export async function joinSharedRoom(
  roomId: string,
  member: SharedRoomMember,
) {
  const safeRoomId = assertSafeId(roomId)
  const safeUid = assertSafeId(member.uid)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    memberUids: arrayUnion(safeUid),
    [`members.${safeUid}`]: {
      uid: safeUid,
      email: member.email.trim().toLowerCase(),
      nickname: member.nickname.trim().slice(0, 40) || member.email,
    },
    updatedAt: serverTimestamp(),
  })
}

export async function updateSharedRoomScene(roomId: string, scene: RoomScene) {
  const safeRoomId = assertSafeId(roomId)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    scene,
    updatedAt: serverTimestamp(),
  })
}

export async function updateSharedRoomInfo(
  roomId: string,
  name: string,
  description: string,
) {
  const safeRoomId = assertSafeId(roomId)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId), {
    name: name.trim().slice(0, 100),
    description: description.trim().slice(0, 240),
    updatedAt: serverTimestamp(),
  })
}

export function subscribeSharedRoom(
  roomId: string,
  onChange: (room: SharedRoomDoc | null) => void,
): Unsubscribe {
  const safeRoomId = assertSafeId(roomId)
  return onSnapshot(
    doc(getWorkhardFirestore(), 'workhard_rooms', safeRoomId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null)
        return
      }
      onChange(parseSharedRoom(snap.id, snap.data()))
    },
    () => onChange(null),
  )
}

export function subscribeMySharedRooms(
  uid: string,
  onChange: (rooms: SharedRoomDoc[]) => void,
): Unsubscribe {
  const safeUid = assertSafeId(uid)
  const q = query(
    collection(getWorkhardFirestore(), 'workhard_rooms'),
    where('memberUids', 'array-contains', safeUid),
  )
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.flatMap((d) => {
        const parsed = parseSharedRoom(d.id, d.data())
        return parsed ? [parsed] : []
      })
      onChange(list)
    },
    () => {},
  )
}
