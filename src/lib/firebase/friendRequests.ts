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

export type FriendRequest = {
  id: string
  fromUid: string
  fromEmail: string
  fromNickname: string
  toUid: string
  toEmail: string
  toNickname: string
  status: 'pending' | 'accepted' | 'rejected'
}

function parseReq(id: string, raw: Record<string, unknown>): FriendRequest | null {
  if (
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
  return {
    id,
    fromUid: raw.fromUid,
    fromEmail: raw.fromEmail,
    fromNickname: typeof raw.fromNickname === 'string' ? raw.fromNickname : raw.fromEmail,
    toUid: raw.toUid,
    toEmail: raw.toEmail,
    toNickname: typeof raw.toNickname === 'string' ? raw.toNickname : raw.toEmail,
    status,
  }
}

export async function sendFriendRequest(input: {
  fromUid: string
  fromEmail: string
  fromNickname: string
  toUid: string
  toEmail: string
  toNickname: string
}) {
  const fromUid = assertSafeId(input.fromUid)
  const toUid = assertSafeId(input.toUid)
  if (fromUid === toUid) throw new Error('SELF_REQUEST')
  const id = `${fromUid}__${toUid}`
  await setDoc(doc(getWorkhardFirestore(), 'workhard_friend_requests', id), {
    fromUid,
    fromEmail: input.fromEmail.trim().toLowerCase(),
    fromNickname: input.fromNickname.trim().slice(0, 40) || input.fromEmail,
    toUid,
    toEmail: input.toEmail.trim().toLowerCase(),
    toNickname: input.toNickname.trim().slice(0, 40) || input.toEmail,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export function subscribeIncomingRequests(
  uid: string,
  onChange: (requests: FriendRequest[]) => void,
): Unsubscribe {
  const safeUid = assertSafeId(uid)
  const q = query(
    collection(getWorkhardFirestore(), 'workhard_friend_requests'),
    where('toUid', '==', safeUid),
    where('status', '==', 'pending'),
  )
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.flatMap((d) => {
        const parsed = parseReq(d.id, d.data())
        return parsed ? [parsed] : []
      })
      onChange(list)
    },
    () => onChange([]),
  )
}

export function subscribeAcceptedOutgoing(
  uid: string,
  onAccepted: (requests: FriendRequest[]) => void,
): Unsubscribe {
  const safeUid = assertSafeId(uid)
  const q = query(
    collection(getWorkhardFirestore(), 'workhard_friend_requests'),
    where('fromUid', '==', safeUid),
    where('status', '==', 'accepted'),
  )
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.flatMap((d) => {
        const parsed = parseReq(d.id, d.data())
        return parsed ? [parsed] : []
      })
      onAccepted(list)
    },
    () => {},
  )
}

export async function respondFriendRequest(
  requestId: string,
  status: 'accepted' | 'rejected',
) {
  await updateDoc(
    doc(getWorkhardFirestore(), 'workhard_friend_requests', requestId),
    {
      status,
      updatedAt: serverTimestamp(),
    },
  )
}
