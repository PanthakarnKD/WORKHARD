import { z } from 'zod'
import { decorKinds, deskStyles } from './furnitureCatalog'
export { decorKinds, type DecorKind } from './furnitureCatalog'

export const responsibilities = [
  'managePeople',
  'createTasks',
  'receiveTasks',
] as const
const point = { x: z.number().min(0).max(100), y: z.number().min(0).max(100) }
const deskSchema = z.object({
  id: z.string(),
  occupant: z.string(),
  style: z.enum(deskStyles).default('basic'),
  ...point,
})
const decorSchema = z.object({
  id: z.string(),
  kind: z.enum(decorKinds),
  ...point,
})
const roleSchema = z.object({
  id: z.string(),
  name: z.string(),
  responsibilities: z.array(z.enum(responsibilities)),
})
export const processStatusSchema = z.enum([
  'assigned',
  'acknowledged',
  'in_progress',
  'completed',
])
export type ProcessStatus = z.infer<typeof processStatusSchema>
export type NormalizedProcessStatus = 'assigned' | 'in_progress' | 'completed'

export function normalizeProcessStatus(
  status?: ProcessStatus,
  completed?: boolean,
): NormalizedProcessStatus {
  if (status === 'completed' || completed) return 'completed'
  if (status === 'in_progress') return 'in_progress'
  return 'assigned'
}

const projectProcessSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  assigneeId: z.string(),
  assigneeName: z.string(),
  assigneeEmail: z.string().default(''),
  completed: z.boolean(),
  status: processStatusSchema.optional(),
  dueDate: z.string().default(''),
  originalDue: z.string().default(''),
  deadlineChanges: z
    .array(
      z.object({
        previous: z.string(),
        next: z.string(),
        reason: z.string(),
        by: z.string(),
        at: z.string(),
      }),
    )
    .default([]),
  updates: z
    .array(
      z.object({
        id: z.string(),
        author: z.string(),
        text: z.string(),
        at: z.string(),
      }),
    )
    .default([]),
})
const taskSchema = projectProcessSchema
  .pick({
    dueDate: true,
    originalDue: true,
    deadlineChanges: true,
    updates: true,
  })
  .extend({
    id: z.string(),
    title: z.string(),
    assignee: z.string(),
    completed: z.boolean(),
  })
const roomProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  dueDate: z.string(),
  processes: z.array(projectProcessSchema),
  createdAt: z.string(),
  archivedAt: z.string().default(''),
  deletedAt: z.string().default(''),
})
export type RoomProject = z.infer<typeof roomProjectSchema>
export const roomSceneSchema = z.object({
  desks: z.array(deskSchema),
  decor: z.array(decorSchema),
  roles: z.array(roleSchema),
  memberRoles: z.record(z.string(), z.string()),
  tasks: z.array(taskSchema),
  projects: z.array(roomProjectSchema).default([]),
})
export type RoomScene = z.infer<typeof roomSceneSchema>
export type Responsibility = (typeof responsibilities)[number]

export function initialRoomScene(): RoomScene {
  return {
    desks: [
      { id: 'owner-desk', occupant: 'owner', style: 'basic', x: 50, y: 43 },
    ],
    decor: [],
    roles: [
      { id: 'member', name: 'Member', responsibilities: ['receiveTasks'] },
    ],
    memberRoles: {},
    tasks: [],
    projects: [],
  }
}

export function sceneId() {
  const values = crypto.getRandomValues(new Uint32Array(2))
  return Array.from(values, (value) => value.toString(16)).join('-')
}

export function reconcileScene(scene: RoomScene, members: string[]): RoomScene {
  const valid = (id: string) => id === 'owner' || members.includes(id)
  return {
    ...scene,
    desks: scene.desks.map((desk) =>
      valid(desk.occupant) ? desk : { ...desk, occupant: '' },
    ),
    memberRoles: Object.fromEntries(
      Object.entries(scene.memberRoles).filter(([id]) => members.includes(id)),
    ),
    tasks: scene.tasks.map((task) =>
      valid(task.assignee) ? task : { ...task, assignee: '' },
    ),
  }
}
