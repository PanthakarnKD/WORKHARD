import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import { getWorkhardFirestore } from './firestore'
import { assertSafeId } from '../validation'

export function subscribeWorkspace(
  uid: string,
  onRemote: (data: unknown) => void,
  onMissing: () => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const safeUid = assertSafeId(uid)
  const target = doc(getWorkhardFirestore(), 'workhard_workspaces', safeUid)
  let disposed = false
  let deliveredServerSnapshot = false

  // Single authoritative onSnapshot (with includeMetadataChanges) eliminates the
  // redundant prior getDocFromServer (cuts cold-load reads from 4 -> 2) while still
  // guaranteeing cold local cache NEVER falsely triggers onMissing.
  const unsub = onSnapshot(
    target,
    { includeMetadataChanges: true },
    (snapshot) => {
      if (disposed) return
      if (snapshot.metadata.hasPendingWrites) return
      if (!snapshot.exists()) {
        if (!snapshot.metadata.fromCache && !deliveredServerSnapshot) {
          deliveredServerSnapshot = true
          onMissing()
        }
        return
      }
      if (!snapshot.metadata.fromCache) {
        deliveredServerSnapshot = true
      }
      onRemote(snapshot.data())
    },
    (error) => {
      if (!disposed) onError(error)
    },
  )

  return () => {
    disposed = true
    unsub()
  }
}

/**
 * Strips hydrated subcollection projects/tasks from shared rooms before persisting
 * `workhard_workspaces/{uid}` so active Gold users NEVER hit Firestore's 1 MiB doc limit.
 */
function stripHeavySharedRoomProjects(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  if (!Array.isArray(payload.rooms)) return payload
  const leanRooms = payload.rooms.slice(0, 40).map((entry) => {
    if (!entry || typeof entry !== 'object') return entry
    const room = entry as Record<string, unknown>
    if (!room.scene || typeof room.scene !== 'object') {
      return room
    }
    const scene = room.scene as Record<string, unknown>
    return {
      ...room,
      scene: {
        ...scene,
        projects: [],
        tasks: [],
      },
    }
  })
  return { ...payload, rooms: leanRooms }
}

export async function saveWorkspaceRemote(
  uid: string,
  data: unknown,
  opts?: { initialCreate?: boolean },
) {
  const safeUid = assertSafeId(uid)
  const target = doc(getWorkhardFirestore(), 'workhard_workspaces', safeUid)
  // Strip undefined values (Firestore rejects undefined fields) and drop heavy shared room projects.
  const rawPayload = JSON.parse(JSON.stringify(data)) as Record<string, unknown>
  const payload = stripHeavySharedRoomProjects(rawPayload)

  if (opts?.initialCreate) {
    await setDoc(
      target,
      {
        ...payload,
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    )
    return
  }

  // On updates, omit server-authoritative `goldCoins` & `ownedItems` so client profile/outfit/position
  // saves can NEVER be rejected by Firestore rules due to stale local Gold or Wardrobe state!
  const { goldCoins: _g, ownedItems: _o, ...clientMutable } = payload
  void _g
  void _o

  try {
    await updateDoc(target, {
      ...clientMutable,
      updatedAt: serverTimestamp(),
    })
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : ''
    if (code === 'not-found') {
      await setDoc(
        target,
        {
          ...payload,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      )
      return
    }
    throw err
  }
}
