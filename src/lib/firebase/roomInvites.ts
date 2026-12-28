import {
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

export type RoomInvite = {
  id: string
  roomId: string
  roomName: string
  roomDescription: string
  roomTier: 'office' | 'premium'
  fromUid: string
  fromEmail: string
  fromNickname: string
  toUid: string
  toEmail: string
  toNickname: string
  acceptedByUid?: string
  status: 'pending' | 'accepted' | 'rejected'
}

function parseInvite(
  id: string,
  raw: Record<string, unknown>,
): RoomInvite | null {
  if (
    typeof raw.roomId !== 'string' ||
    typeof raw.roomName !== 'string' ||
    typeof raw.fromUid !== 'string' ||
    typeof raw.toUid !== 'string' ||
    typeof raw.fromEmail !== 'string' ||
    typeof raw.toEmail !== 'string'
  ) {
    return null
  }
  const status =
    raw.status === 'accepted' || raw.status === 'rejected'
      ? raw.status
      : 'pending'
  const roomTier = raw.roomTier === 'premium' ? 'premium' : 'office'
  return {
    id,
    roomId: raw.roomId,
    roomName: raw.roomName,
    roomDescription:
      typeof raw.roomDescription === 'string' ? raw.roomDescription : '',
    roomTier,
    fromUid: raw.fromUid,
    fromEmail: raw.fromEmail,
    fromNickname:
      typeof raw.fromNickname === 'string' ? raw.fromNickname : raw.fromEmail,
    toUid: raw.toUid,
    toEmail: raw.toEmail,
    toNickname:
      typeof raw.toNickname === 'string' ? raw.toNickname : raw.toEmail,
    acceptedByUid:
      typeof raw.acceptedByUid === 'string' ? raw.acceptedByUid : undefined,
    status,
  }
}

export async function sendRoomInvite(input: {
  roomId: string
  roomName: string
  roomDescription: string
  roomTier: 'office' | 'premium'
  fromUid: string
  fromEmail: string
  fromNickname: string
  toUid?: string
  toEmail: string
  toNickname?: string
}): Promise<string> {
  const fromUid = assertSafeId(input.fromUid)
  const roomId = assertSafeId(input.roomId)
  const cleanEmail = input.toEmail.trim().toLowerCase()
  const isExternal = !input.toUid
  const toUid = isExternal ? `ext:${cleanEmail}` : assertSafeId(input.toUid!)
  if (fromUid === toUid) throw new Error('SELF_INVITE')
  const id = isExternal ? `${roomId}__${cleanEmail}` : `${roomId}__${toUid}`
  await setDoc(doc(getWorkhardFirestore(), 'workhard_room_invites', id), {
    roomId,
    roomName: input.roomName.trim().slice(0, 80),
    roomDescription: input.roomDescription.trim().slice(0, 240),
    roomTier: input.roomTier === 'premium' ? 'premium' : 'office',
    fromUid,
    fromEmail: input.fromEmail.trim().toLowerCase(),
    fromNickname: input.fromNickname.trim().slice(0, 40) || input.fromEmail,
    toUid,
    toEmail: cleanEmail,
    toNickname: (input.toNickname || cleanEmail).trim().slice(0, 40) || cleanEmail,
    external: isExternal,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return id
}

export function subscribeIncomingRoomInvites(
  uid: string,
  onChange: (invites: RoomInvite[]) => void,
  email?: string | null,
): Unsubscribe {
  const safeUid = assertSafeId(uid)
  const cleanEmail = email?.trim().toLowerCase() || ''
  let byUid: RoomInvite[] = []
  let byEmail: RoomInvite[] = []

  const emit = () => {
    const map = new Map<string, RoomInvite>()
    for (const inv of byUid) map.set(inv.id, inv)
    for (const inv of byEmail) map.set(inv.id, inv)
    onChange(Array.from(map.values()))
  }

  const qUid = query(
    collection(getWorkhardFirestore(), 'workhard_room_invites'),
    where('toUid', '==', safeUid),
    where('status', '==', 'pending'),
  )
  const unsubUid = onSnapshot(
    qUid,
    (snapshot) => {
      byUid = snapshot.docs.flatMap((d) => {
        const parsed = parseInvite(d.id, d.data())
        return parsed ? [parsed] : []
      })
      emit()
    },
    () => {
      byUid = []
      emit()
    },
  )

  let unsubEmail: Unsubscribe | null = null
  if (cleanEmail) {
    const qEmail = query(
      collection(getWorkhardFirestore(), 'workhard_room_invites'),
      where('toEmail', '==', cleanEmail),
      where('status', '==', 'pending'),
    )
    unsubEmail = onSnapshot(
      qEmail,
      (snapshot) => {
        byEmail = snapshot.docs.flatMap((d) => {
          const parsed = parseInvite(d.id, d.data())
          return parsed ? [parsed] : []
        })
        emit()
      },
      () => {
        byEmail = []
        emit()
      },
    )
  }

  return () => {
    unsubUid()
    unsubEmail?.()
  }
}

export function subscribeOutgoingRoomInvites(
  uid: string,
  onChange: (invites: RoomInvite[]) => void,
): Unsubscribe {
  const safeUid = assertSafeId(uid)
  const q = query(
    collection(getWorkhardFirestore(), 'workhard_room_invites'),
    where('fromUid', '==', safeUid),
  )
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.flatMap((d) => {
        const parsed = parseInvite(d.id, d.data())
        return parsed ? [parsed] : []
      })
      onChange(list)
    },
    () => onChange([]),
  )
}

export async function respondRoomInvite(
  inviteId: string,
  status: 'accepted' | 'rejected',
  acceptorUid?: string,
) {
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  }
  if (status === 'accepted' && acceptorUid) {
    payload.acceptedByUid = assertSafeId(acceptorUid)
  }
  await updateDoc(
    doc(getWorkhardFirestore(), 'workhard_room_invites', inviteId),
    payload,
  )
}
