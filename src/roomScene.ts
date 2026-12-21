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
const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  assignee: z.string(),
  completed: z.boolean(),
})
export const roomSceneSchema = z.object({
  desks: z.array(deskSchema),
  decor: z.array(decorSchema),
  roles: z.array(roleSchema),
  memberRoles: z.record(z.string(), z.string()),
  tasks: z.array(taskSchema),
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
