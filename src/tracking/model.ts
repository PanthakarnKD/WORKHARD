import { z } from 'zod'
import { httpsUrlSchema } from '../lib/validation'

export const statuses = [
  'NOT_STARTED',
  'READY',
  'ASSIGNED',
  'IN_PROGRESS',
  'WAITING',
  'PENDING_INFORMATION',
  'PENDING_APPROVAL',
  'ON_HOLD',
  'REWORK',
  'COMPLETED',
  'CANCELLED',
] as const
export const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const
export const statusSchema = z.enum(statuses)
export const prioritySchema = z.enum(priorities)
const actorSchema = z.object({ id: z.string(), name: z.string() })
export type Actor = z.infer<typeof actorSchema>
const stamp = z.number().int().nonnegative()
const statusEntry = z.object({
  status: statusSchema,
  at: stamp,
  actor: actorSchema,
})
const assignment = z.object({
  people: z.array(actorSchema),
  at: stamp,
  actor: actorSchema,
  reason: z.string(),
})
const dueChange = z.object({
  original: stamp.nullable(),
  previous: stamp.nullable(),
  next: stamp.nullable(),
  at: stamp,
  actor: actorSchema,
  reason: z.string(),
})
const attachment = z.object({
  name: z.string(),
  path: z.string(),
  url: httpsUrlSchema,
  size: z.number().nonnegative(),
})
export type Attachment = z.infer<typeof attachment>
export const processSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  priority: prioritySchema,
  startDate: stamp.nullable(),
  dueDate: stamp.nullable(),
  originalDue: stamp.nullable(),
  estimateMinutes: z.number().nonnegative(),
  weight: z.number().positive(),
  progress: z.number().min(0).max(100),
  mode: z.enum(['SEQUENTIAL', 'PARALLEL']),
  dependencies: z.array(z.string()),
  delayCause: z
    .enum(['UNKNOWN', 'ASSIGNEE', 'INFORMATION', 'EXTERNAL'])
    .default('UNKNOWN'),
  checklist: z.array(
    z.object({ id: z.string(), text: z.string(), done: z.boolean() }),
  ),
  notes: z.string(),
  attachments: z.array(attachment),
  status: statusSchema,
  statusHistory: z.array(statusEntry),
  assignments: z.array(assignment),
  dueHistory: z.array(dueChange),
})
export type TrackingProcess = z.infer<typeof processSchema>
export const taskSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  project: z.string(),
  department: z.string(),
  priority: prioritySchema,
  createdBy: actorSchema,
  createdAt: stamp,
  updatedAt: stamp,
  startDate: stamp.nullable(),
  dueDate: stamp.nullable(),
  originalDue: stamp.nullable(),
  state: z.enum(['OPEN', 'CLOSED', 'CANCELLED', 'ARCHIVED']),
  closedAt: stamp.nullable(),
  tags: z.array(z.string()),
  watchers: z.array(actorSchema),
  notes: z.string(),
  attachments: z.array(attachment),
  processes: z.array(processSchema),
  dueHistory: z.array(dueChange),
})
export type TrackingTask = z.infer<typeof taskSchema>
export type TrackingStatus = (typeof statuses)[number]
export type Priority = (typeof priorities)[number]
export const activitySchema = z.object({
  id: z.string(),
  at: stamp,
  actor: actorSchema,
  type: z.string(),
  processId: z.string().default(''),
  text: z.string().default(''),
  replyTo: z.string().default(''),
  mentions: z.array(z.string()).default([]),
  attachments: z.array(attachment).default([]),
})
export type Activity = z.infer<typeof activitySchema>

export function trackingId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
    n.toString(16).padStart(8, '0'),
  ).join('')
}
export function currentPeople(process: TrackingProcess) {
  return process.assignments.at(-1)?.people ?? []
}
export function prerequisites(task: TrackingTask, process: TrackingProcess) {
  const index = task.processes.findIndex((item) => item.id === process.id)
  const previous =
    process.mode === 'SEQUENTIAL' && index > 0
      ? [task.processes[index - 1].id]
      : []
  return [...new Set([...process.dependencies, ...previous])]
}
export function isReady(task: TrackingTask, process: TrackingProcess) {
  return prerequisites(task, process).every(
    (id) => task.processes.find((p) => p.id === id)?.status === 'COMPLETED',
  )
}
export function hasCycle(task: TrackingTask) {
  const visiting = new Set<string>(),
    visited = new Set<string>()
  const visit = (id: string): boolean => {
    if (visiting.has(id)) return true
    if (visited.has(id)) return false
    const item = task.processes.find((p) => p.id === id)
    if (!item) return true
    visiting.add(id)
    if (prerequisites(task, item).some(visit)) return true
    visiting.delete(id)
    visited.add(id)
    return false
  }
  return task.processes.some((p) => visit(p.id))
}
export function progress(task: TrackingTask) {
  const total = task.processes.reduce((sum, p) => sum + p.weight, 0)
  return total
    ? Math.round(
        task.processes.reduce((sum, p) => sum + p.progress * p.weight, 0) /
          total,
      )
    : task.state === 'CLOSED'
      ? 100
      : 0
}
export function durations(process: TrackingProcess, now: number) {
  const history = process.statusHistory
  let waiting = 0,
    working = 0
  const waitStatuses: TrackingStatus[] = [
    'WAITING',
    'PENDING_INFORMATION',
    'PENDING_APPROVAL',
    'ON_HOLD',
  ]
  history.forEach((entry, i) => {
    const end = history[i + 1]?.at ?? now
    const elapsed = Math.max(0, end - entry.at)
    if (waitStatuses.includes(entry.status)) waiting += elapsed
    if (entry.status === 'IN_PROGRESS' || entry.status === 'REWORK')
      working += elapsed
  })
  const started = history.find(
    (entry) => entry.status === 'IN_PROGRESS' || entry.status === 'REWORK',
  )?.at
  const finished =
    process.status === 'COMPLETED' || process.status === 'CANCELLED'
      ? history.at(-1)?.at
      : undefined
  const assignment = process.assignments.at(-1)
  return {
    assignment: assignment?.people.length
      ? Math.max(0, (finished ?? now) - assignment.at)
      : 0,
    process:
      started === undefined ? 0 : Math.max(0, (finished ?? now) - started),
    waiting,
    working,
    overdue: overdueTime(
      process.originalDue,
      process.dueHistory,
      process.dueDate,
      finished ?? now,
    ),
    started,
    finished,
  }
}
// Sum overdue periods across deadline revisions so extensions retain past delays.
export function overdueTime(
  original: number | null,
  changes: TrackingProcess['dueHistory'],
  _current: number | null,
  end: number,
) {
  let total = 0,
    from = 0,
    due = original
  for (const change of changes) {
    const until = Math.min(end, change.at)
    if (due !== null) total += Math.max(0, until - Math.max(from, due))
    if (change.at >= end) return total
    from = change.at
    due = change.next
  }
  return total + (due === null ? 0 : Math.max(0, end - Math.max(from, due)))
}
export function changeStatus(
  task: TrackingTask,
  id: string,
  status: TrackingStatus,
  actor: Actor,
  at: number,
) {
  const process = task.processes.find((p) => p.id === id)
  if (!process) throw new Error('PROCESS_NOT_FOUND')
  if (
    ['IN_PROGRESS', 'REWORK', 'COMPLETED'].includes(status) &&
    !isReady(task, process)
  )
    throw new Error('DEPENDENCY_BLOCKED')
  return {
    ...task,
    processes: task.processes.map((p) =>
      p.id !== id
        ? p
        : {
            ...p,
            status,
            progress:
              status === 'COMPLETED'
                ? 100
                : p.progress === 100
                  ? 0
                  : p.progress,
            statusHistory: [...p.statusHistory, { status, at, actor }],
          },
    ),
  }
}
export function emptyProcess(
  name: string,
  actor: Actor,
  at: number,
): TrackingProcess {
  return {
    id: trackingId(),
    name,
    description: '',
    priority: 'MEDIUM',
    startDate: null,
    dueDate: null,
    originalDue: null,
    estimateMinutes: 0,
    weight: 1,
    progress: 0,
    mode: 'PARALLEL',
    dependencies: [],
    checklist: [],
    notes: '',
    attachments: [],
    delayCause: 'UNKNOWN',
    status: 'NOT_STARTED',
    statusHistory: [{ status: 'NOT_STARTED', at, actor }],
    assignments: [],
    dueHistory: [],
  }
}
