import type { useLocalWorkspace } from '../localWorkspace'

type Room = ReturnType<typeof useLocalWorkspace>['data']['rooms'][number]

export function assignedRoomTasks(rooms: Room[], userId: string) {
  return rooms.flatMap((room) =>
    room.scene.tasks
      .filter((task) => task.assignee === 'owner' || task.assignee === userId)
      .map((task) => ({ room, task })),
  )
}

export function assignedRoomProcesses(rooms: Room[], userId: string) {
  return rooms.flatMap((room) =>
    room.scene.projects
      .filter((project) => !project.archivedAt)
      .flatMap((project) =>
        project.processes
          .filter(
            (process) =>
              process.assigneeId === 'owner' || process.assigneeId === userId,
          )
          .map((process) => ({ room, project, process })),
      ),
  )
}
