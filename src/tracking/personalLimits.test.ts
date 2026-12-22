import { expect, test } from 'vitest'
import { canCreatePersonalTask } from './personalLimits'
import { assignedRoomTasks } from './roomAssignments'
import { initialRoomScene, roomSceneSchema } from '../roomScene'

test('personal task limits include all previously created tasks', () => {
  expect(canCreatePersonalTask('member', 9)).toBe(true)
  expect(canCreatePersonalTask('member', 10)).toBe(false)
  expect(canCreatePersonalTask('gold', 99)).toBe(true)
  expect(canCreatePersonalTask('gold', 100)).toBe(false)
})

test('only shows room tasks assigned to the current workspace owner', () => {
  const room = {
    id: 'room',
    name: 'Studio',
    description: '',
    createdAt: '2026-12-22',
    memberIds: ['friend'],
    scene: roomSceneSchema.parse({
      ...initialRoomScene(),
      tasks: [
        { id: '1', title: 'Owner task', assignee: 'owner', completed: false },
        { id: '2', title: 'Friend task', assignee: 'friend', completed: false },
        { id: '3', title: 'Unassigned', assignee: '', completed: false },
        { id: '4', title: 'ID task', assignee: 'WH-123', completed: true },
      ],
    }),
  }
  expect(
    assignedRoomTasks([room], 'WH-123').map(({ task }) => task.id),
  ).toEqual(['1', '4'])
})
