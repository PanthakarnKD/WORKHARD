import type { useLocalWorkspace } from '../localWorkspace'

type Room = ReturnType<typeof useLocalWorkspace>['data']['rooms'][number]

export function assignedRoomTasks(rooms: Room[], userId: string) {
  return rooms
    .filter((room) => !room.deletedAt)
    .flatMap((room) => {
      const isRoomOwner = !room.ownerUid || room.ownerUid === userId
      return room.scene.tasks
        .filter(
          (task) =>
            (isRoomOwner && task.assignee === 'owner') ||
            task.assignee === userId,
        )
        .map((task) => ({ room, task }))
    })
}

export function assignedRoomProcesses(
  rooms: Room[],
  userId: string,
  userEmail = '',
) {
  const email = userEmail.trim().toLowerCase()
  return rooms
    .filter((room) => !room.deletedAt)
    .flatMap((room) => {
      const isRoomOwner = !room.ownerUid || room.ownerUid === userId
      return room.scene.projects
        .filter((project) => !project.archivedAt && !project.deletedAt)
        .flatMap((project) =>
          project.processes
            .filter(
              (process) =>
                (isRoomOwner && process.assigneeId === 'owner') ||
                process.assigneeId === userId ||
                Boolean(
                  email &&
                    process.assigneeEmail &&
                    process.assigneeEmail.trim().toLowerCase() === email,
                ),
            )
            .map((process) => ({ room, project, process })),
        )
    })
}
