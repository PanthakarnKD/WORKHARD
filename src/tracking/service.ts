import {
  collection,
  doc,
  getDocFromServer,
  getCountFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  startAfter,
  runTransaction,
  serverTimestamp,
  type DocumentSnapshot,
} from 'firebase/firestore'
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage'
import { getWorkhardFirestore } from '../lib/firebase/firestore'
import { assertSafeId, isValidAttachment } from '../lib/validation'
import type { DemoPlan } from '../localWorkspace'
import { canCreatePersonalTask } from './personalLimits'
import {
  activitySchema,
  taskSchema,
  trackingId,
  hasCycle,
  type Actor,
  type Activity,
  type Attachment,
  type TrackingTask,
} from './model'

const PAGE = 100
function tasks(workspaceId: string) {
  return collection(
    getWorkhardFirestore(),
    'workhard_task_tracking',
    assertSafeId(workspaceId),
    'tasks',
  )
}
function taskDocId(id: string) {
  return assertSafeId(id.replace(/^WH-T-/, ''))
}
export async function listTasks(
  workspaceId: string,
  cursor?: DocumentSnapshot,
) {
  const q = query(
    tasks(workspaceId),
    orderBy('updatedAt', 'desc'),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(PAGE),
  )
  const result = await getDocsFromServer(q)
  return {
    items: result.docs.flatMap((entry) => {
      const parsed = taskSchema.safeParse(entry.data())
      return parsed.success ? [parsed.data] : []
    }),
    cursor: result.docs.length === PAGE ? result.docs.at(-1) : undefined,
  }
}
export async function getTask(workspaceId: string, id: string) {
  const snapshot = await getDocFromServer(doc(tasks(workspaceId), taskDocId(id)))
  if (!snapshot.exists()) throw new Error('TASK_NOT_FOUND')
  return taskSchema.parse(snapshot.data())
}
export async function listActivity(
  workspaceId: string,
  id: string,
  cursor?: DocumentSnapshot,
) {
  const q = query(
    collection(tasks(workspaceId), taskDocId(id), 'activity'),
    orderBy('at', 'desc'),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(100),
  )
  const result = await getDocsFromServer(q)
  return {
    items: result.docs.flatMap((entry) => {
      const parsed = activitySchema.safeParse(entry.data())
      return parsed.success ? [parsed.data] : []
    }),
    cursor: result.docs.length === 100 ? result.docs.at(-1) : undefined,
  }
}
export type EventInput = {
  type: string
  processId?: string
  text?: string
  replyTo?: string
  mentions?: string[]
  attachments?: Attachment[]
}
function changes(before: TrackingTask, after: TrackingTask): EventInput[] {
  const events: EventInput[] = []
  if (before.dueDate !== after.dueDate)
    events.push({
      type: 'DEADLINE_CHANGED',
      text: after.dueHistory.at(-1)?.reason ?? '',
    })
  for (const p of after.processes) {
    const old = before.processes.find((item) => item.id === p.id)
    if (!old) {
      events.push({ type: 'PROCESS_ADDED', processId: p.id, text: p.name })
      continue
    }
    if (old.status !== p.status)
      events.push({
        type: 'STATUS_CHANGED',
        processId: p.id,
        text: old.status + ' → ' + p.status,
      })
    if (JSON.stringify(old.assignments) !== JSON.stringify(p.assignments))
      events.push({
        type: old.assignments.length ? 'TRANSFERRED' : 'ASSIGNED',
        processId: p.id,
        text:
          (old.assignments
            .at(-1)
            ?.people.map((a) => a.name)
            .join(', ') ?? '—') +
          ' → ' +
          (p.assignments
            .at(-1)
            ?.people.map((a) => a.name)
            .join(', ') ?? '—') +
          ' · ' +
          (p.assignments.at(-1)?.reason ?? ''),
      })
    if (old.dueDate !== p.dueDate)
      events.push({
        type: 'DEADLINE_CHANGED',
        processId: p.id,
        text: p.dueHistory.at(-1)?.reason ?? '',
      })
  }
  for (const p of before.processes)
    if (!after.processes.some((item) => item.id === p.id))
      events.push({ type: 'PROCESS_REMOVED', processId: p.id, text: p.name })
  return events
}
function eventData(actor: Actor, event: EventInput, at: number): Activity {
  return {
    id: trackingId(),
    actor,
    at,
    type: event.type,
    processId: event.processId ?? '',
    text: event.text ?? '',
    replyTo: event.replyTo ?? '',
    mentions: event.mentions ?? [],
    attachments: event.attachments ?? [],
  }
}
export async function createTask(
  workspaceId: string,
  input: Omit<TrackingTask, 'id' | 'createdAt' | 'updatedAt'>,
  plan: DemoPlan = 'member',
) {
  const target = doc(tasks(workspaceId))
  const now = Date.now()
  const task = taskSchema.parse({
    ...input,
    id: 'WH-T-' + target.id,
    createdAt: now,
    updatedAt: now,
  })
  if (hasCycle(task)) throw new Error('DEPENDENCY_CYCLE')
  const event = eventData(task.createdBy, { type: 'CREATED' }, now)
  const log = doc(collection(target, 'activity'), event.id)
  const counter = doc(
    getWorkhardFirestore(),
    'workhard_task_tracking',
    assertSafeId(workspaceId),
  )
  // Existing tracking tasks predate the counter and are personal tasks.
  const previous = await getDocFromServer(counter)
  const initialCount =
    typeof previous.data()?.personalTaskCount === 'number'
      ? (previous.data()!.personalTaskCount as number)
      : (await getCountFromServer(tasks(workspaceId))).data().count
  await runTransaction(getWorkhardFirestore(), async (tx) => {
    const snapshot = await tx.get(counter)
    const count = Number(snapshot.data()?.personalTaskCount ?? initialCount)
    if (!canCreatePersonalTask(plan, count))
      throw new Error('PERSONAL_TASK_LIMIT')
    tx.set(counter, { personalTaskCount: count + 1 }, { merge: true })
    tx.set(target, task)
    tx.set(log, { ...event, recordedAt: serverTimestamp() })
  })
  return task.id
}
export async function updateTask(
  workspaceId: string,
  id: string,
  actor: Actor,
  event: EventInput,
  edit: (current: TrackingTask, at: number) => TrackingTask,
) {
  const target = doc(tasks(workspaceId), taskDocId(id))
  const eventId = trackingId()
  await runTransaction(getWorkhardFirestore(), async (tx) => {
    const snapshot = await tx.get(target)
    if (!snapshot.exists()) throw new Error('TASK_NOT_FOUND')
    const current = taskSchema.parse(snapshot.data())
    const at = Date.now()
    const next = taskSchema.parse({
      ...edit(current, at),
      id: current.id,
      createdAt: current.createdAt,
      createdBy: current.createdBy,
      updatedAt: at,
    })
    if (hasCycle(next)) throw new Error('DEPENDENCY_CYCLE')
    tx.set(target, next)
    const derived = changes(current, next)
    const entries = [
      ...derived,
      ...(derived.some(
        (entry) =>
          entry.type === event.type &&
          (entry.processId ?? '') === (event.processId ?? ''),
      )
        ? []
        : [event]),
    ]
    entries.forEach((entry, index) => {
      const key = index ? eventId + '-' + index : eventId
      const record = { ...eventData(actor, entry, at), id: key }
      tx.set(doc(collection(target, 'activity'), key), {
        ...record,
        recordedAt: serverTimestamp(),
      })
    })
  })
}
export async function uploadAttachment(
  workspaceId: string,
  file: File,
): Promise<Attachment> {
  const safeWorkspace = assertSafeId(workspaceId)
  if (!isValidAttachment(file)) {
    throw new Error('INVALID_ATTACHMENT')
  }
  const storage = getStorage(getWorkhardFirestore().app)
  const path = 'workhard-task-files/' + safeWorkspace + '/' + trackingId()
  const target = ref(storage, path)
  await uploadBytes(target, file, {
    contentType: file.type || 'application/octet-stream',
  })
  return {
    name: file.name.slice(0, 200),
    path,
    url: await getDownloadURL(target),
    size: file.size,
  }
}
