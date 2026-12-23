import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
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
  return onSnapshot(
    target,
    (snapshot) => {
      // Skip local echo before Firestore confirms server write.
      if (snapshot.metadata.hasPendingWrites) return
      if (!snapshot.exists()) {
        onMissing()
        return
      }
      onRemote(snapshot.data())
    },
    (error) => onError(error),
  )
}

export async function saveWorkspaceRemote(uid: string, data: unknown) {
  const safeUid = assertSafeId(uid)
  const target = doc(getWorkhardFirestore(), 'workhard_workspaces', safeUid)
  // Strip undefined values (Firestore rejects undefined fields).
  const payload = JSON.parse(JSON.stringify(data)) as Record<string, unknown>
  await setDoc(
    target,
    {
      ...payload,
      updatedAt: serverTimestamp(),
    },
    { merge: false },
  )
}
