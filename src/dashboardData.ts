import type { useLocalWorkspace } from './localWorkspace'
import type { TrackingTask } from './tracking/model'
import { localDate, overdueDays } from './roomProcessDates'
import {
  assignedRoomProcesses,
  assignedRoomTasks,
} from './tracking/roomAssignments'

type Room = ReturnType<typeof useLocalWorkspace>['data']['rooms'][number]
type RoomProcess = Room['scene']['projects'][number]['processes'][number]
type RoomTask = Room['scene']['tasks'][number]

export type DashboardItem =
  | { kind: 'personal'; key: string; name: string; due: string; taskId: string }
  | {
    kind: 'process'
    key: string
    name: string
    due: string
    room: Room
    projectId: string
    process: RoomProcess
    index: number
    projectName: string
  }
  | {
    kind: 'roomTask'
    key: string
    name: string
    due: string
    room: Room
    task: RoomTask
  }

export function dashboardItems(
  rooms: Room[],
  userId: string,
  tasks: TrackingTask[],
  userEmail = '',
): DashboardItem[] {
  const personal: DashboardItem[] = tasks
    .filter(
      (task) =>
        task.state === 'OPEN' &&
        (!task.processes.length ||
          task.processes.some(
            (p) => !['COMPLETED', 'CANCELLED'].includes(p.status),
          )),
    )
    .map((task) => {
      const dates = [
        ...(task.dueDate === null ? [] : [task.dueDate]),
        ...task.processes
          .filter(
            (p) =>
              !['COMPLETED', 'CANCELLED'].includes(p.status) &&
              p.dueDate !== null,
          )
          .map((p) => p.dueDate!),
      ]
      return {
        kind: 'personal',
        key: 'personal:' + task.id,
        name: task.name,
        due: dates.length ? localDate(new Date(Math.min(...dates))) : '',
        taskId: task.id,
      }
    })
  const processes: DashboardItem[] = assignedRoomProcesses(
    rooms,
    userId,
    userEmail,
  )
    .filter(({ process }) => !process.completed)
    .map(({ room, project, process }) => ({
      kind: 'process',
      key: [room.id, project.id, process.id].join(':'),
      name: process.name,
      due: process.dueDate,
      room,
      projectId: project.id,
      process,
      index: project.processes.findIndex((p) => p.id === process.id),
      projectName: project.name,
    }))
  const legacy: DashboardItem[] = assignedRoomTasks(rooms, userId)
    .filter(({ task }) => !task.completed)
    .map(({ room, task }) => ({
      kind: 'roomTask',
      key: room.id + ':' + task.id,
      name: task.title,
      due: task.dueDate,
      room,
      task,
    }))
  return [...personal, ...processes, ...legacy]
}

export function dashboardGroups(items: DashboardItem[], today = localDate()) {
  const overdue = items
    .filter((item) => item.due && overdueDays(item.due, today) > 0)
    .sort((a, b) => a.due.localeCompare(b.due))
  const upcoming = items
    .filter((item) => item.due && item.due >= today)
    .sort((a, b) => a.due.localeCompare(b.due))
  const soon = upcoming.filter((item) => {
    const [y, m, d] = today.split('-').map(Number)
    const last = new Date(Date.UTC(y, m - 1, d + 7)).toISOString().slice(0, 10)
    return item.due <= last
  })
  const later = [
    ...upcoming.filter((item) => !soon.includes(item)),
    ...items.filter((item) => !item.due),
  ]
  return { overdue, soon, later, nearest: upcoming[0] ?? overdue.at(-1) }
}
