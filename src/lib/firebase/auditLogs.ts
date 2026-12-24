import {
  addDoc,
  collection,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { getWorkhardFirestore } from './firestore'

export type AuditAction =
  | 'account_created'
  | 'room_created'
  | 'room_deleted'
  | 'wardrobe_purchased'
  | 'gold_adjusted'
  | 'gold_member_granted'
  | 'gold_member_revoked'
  | 'user_blocked'
  | 'user_deleted'

export type AuditLogEntry = {
  id: string
  actorUid: string
  actorEmail: string
  actorNickname: string
  action: AuditAction
  detail: string
  createdAtMs: number
}

const VALID_ACTIONS = new Set<AuditAction>([
  'account_created',
  'room_created',
  'room_deleted',
  'wardrobe_purchased',
  'gold_adjusted',
  'gold_member_granted',
  'gold_member_revoked',
  'user_blocked',
  'user_deleted',
])

export async function logAuditEvent(input: {
  actorUid: string
  actorEmail: string
  actorNickname?: string
  action: AuditAction
  detail: string
}) {
  try {
    await addDoc(collection(getWorkhardFirestore(), 'workhard_audit_logs'), {
      actorUid: input.actorUid,
      actorEmail: input.actorEmail.trim().toLowerCase().slice(0, 160),
      actorNickname: (input.actorNickname ?? '').trim().slice(0, 60),
      action: input.action,
      detail: input.detail.trim().slice(0, 240),
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    })
  } catch {
    // Non-blocking audit logging: never break user flows if offline or restricted.
  }
}

export async function listAuditLogsPage(options?: {
  pageSize?: number
  cursor?: QueryDocumentSnapshot
  action?: AuditAction | 'all'
}): Promise<{
  items: AuditLogEntry[]
  cursor: QueryDocumentSnapshot | undefined
  hasMore: boolean
}> {
  const pageSize = options?.pageSize ?? 50
  const db = getWorkhardFirestore()
  const base = collection(db, 'workhard_audit_logs')
  const q =
    options?.action && options.action !== 'all'
      ? query(
          base,
          where('action', '==', options.action),
          orderBy('createdAtMs', 'desc'),
          ...(options.cursor ? [startAfter(options.cursor)] : []),
          limit(pageSize),
        )
      : query(
          base,
          orderBy('createdAtMs', 'desc'),
          ...(options?.cursor ? [startAfter(options.cursor)] : []),
          limit(pageSize),
        )
  const snap = await getDocsFromServer(q)
  const items: AuditLogEntry[] = snap.docs.flatMap((d) => {
    const raw = d.data()
    if (
      typeof raw.action !== 'string' ||
      !VALID_ACTIONS.has(raw.action as AuditAction)
    ) {
      return []
    }
    return [
      {
        id: d.id,
        actorUid: typeof raw.actorUid === 'string' ? raw.actorUid : '',
        actorEmail: typeof raw.actorEmail === 'string' ? raw.actorEmail : '',
        actorNickname:
          typeof raw.actorNickname === 'string' ? raw.actorNickname : '',
        action: raw.action as AuditAction,
        detail: typeof raw.detail === 'string' ? raw.detail : '',
        createdAtMs:
          typeof raw.createdAtMs === 'number' && Number.isFinite(raw.createdAtMs)
            ? raw.createdAtMs
            : 0,
      },
    ]
  })
  return {
    items,
    cursor: snap.docs.at(-1),
    hasMore: snap.docs.length === pageSize,
  }
}
