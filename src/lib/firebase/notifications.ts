import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore'
import { getWorkhardFirestore } from './firestore'
import { assertSafeId } from '../validation'

export type TaskNotification = {
  id: string
  toUid: string
  fromUid: string
  fromName: string
  roomId: string
  roomName: string
  title: string
  body: string
  read: boolean
  createdAtMs: number
}

export async function sendTaskNotification(input: {
  toUid: string
  fromUid: string
  fromName: string
  roomId: string
  roomName: string
  title: string
  body: string
}): Promise<void> {
  if (!input.toUid || !input.fromUid || input.toUid === input.fromUid) return
  const safeRoomId = assertSafeId(input.roomId)
  const safeToUid = assertSafeId(input.toUid)
  const safeFromUid = assertSafeId(input.fromUid)
  await addDoc(collection(getWorkhardFirestore(), 'workhard_notifications'), {
    toUid: safeToUid,
    fromUid: safeFromUid,
    fromName: input.fromName.trim().slice(0, 60) || 'Member',
    roomId: safeRoomId,
    roomName: input.roomName.trim().slice(0, 100),
    title: input.title.trim().slice(0, 120),
    body: input.body.trim().slice(0, 300),
    read: false,
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  })
}

export function subscribeMyNotifications(
  uid: string,
  onChange: (items: TaskNotification[]) => void,
): Unsubscribe {
  const safeUid = assertSafeId(uid)
  const q = query(
    collection(getWorkhardFirestore(), 'workhard_notifications'),
    where('toUid', '==', safeUid),
    limit(25),
  )
  return onSnapshot(
    q,
    (snap) => {
      const items: TaskNotification[] = snap.docs
        .map((d) => {
          const raw = d.data() as Record<string, unknown>
          return {
            id: d.id,
            toUid: typeof raw.toUid === 'string' ? raw.toUid : safeUid,
            fromUid: typeof raw.fromUid === 'string' ? raw.fromUid : '',
            fromName:
              typeof raw.fromName === 'string' ? raw.fromName : 'Member',
            roomId: typeof raw.roomId === 'string' ? raw.roomId : '',
            roomName: typeof raw.roomName === 'string' ? raw.roomName : '',
            title: typeof raw.title === 'string' ? raw.title : '',
            body: typeof raw.body === 'string' ? raw.body : '',
            read: raw.read === true,
            createdAtMs:
              typeof raw.createdAtMs === 'number' ? raw.createdAtMs : 0,
          }
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs)
      onChange(items)
    },
    () => {
      onChange([])
    },
  )
}

export async function markNotificationRead(notifId: string): Promise<void> {
  const safeId = assertSafeId(notifId)
  await updateDoc(doc(getWorkhardFirestore(), 'workhard_notifications', safeId), {
    read: true,
  })
}

export async function deleteNotification(notifId: string): Promise<void> {
  const safeId = assertSafeId(notifId)
  await deleteDoc(doc(getWorkhardFirestore(), 'workhard_notifications', safeId))
}
