import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import type { DocumentSnapshot } from 'firebase/firestore'
import { useLocalWorkspace } from '../localWorkspace'
import { useAuth } from '../authContext'
import { useLocale } from '../locale'
import { PersonalTaskCreator, PersonalTaskList } from './PersonalTaskUI'
import TaskDetail from './TaskDetail'
import { createTask, listTasks, updateTask } from './service'
import { personalTaskLimits } from './personalLimits'
import { useTrackingText } from './ui'

export default function TrackingPage() {
  const { taskId } = useParams()
  const { data } = useLocalWorkspace()
  const { user } = useAuth()
  const { t } = useLocale()
  const workspaceId = user?.uid ?? data.id
  const actor = {
    id: workspaceId,
    name: data.nickname || user?.displayName || user?.email || workspaceId,
  }
  const people = [
    actor,
    ...data.friends.map((f) => ({ id: f.id, name: f.nickname })),
  ]
  if (taskId)
    return (
      <TaskDetail
        key={taskId}
        workspaceId={workspaceId}
        id={taskId}
        actor={actor}
        people={people}
        plan={data.plan}
      />
    )
  return (
    <TaskList
      workspaceId={workspaceId}
      actor={actor}
      plan={data.plan}
      signedIn={Boolean(user)}
      authNote={t('authRequiredTasks')}
    />
  )
}
function TaskList({
  workspaceId,
  actor,
  plan,
  signedIn,
  authNote,
}: {
  workspaceId: string
  actor: { id: string; name: string }
  plan: 'member' | 'gold'
  signedIn: boolean
  authNote: string
}) {
  const { l } = useTrackingText()
  const client = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const result = useInfiniteQuery({
    queryKey: ['tracking-list', workspaceId],
    initialPageParam: undefined as DocumentSnapshot | undefined,
    queryFn: ({ pageParam }) => listTasks(workspaceId, pageParam),
    getNextPageParam: (page) => page.cursor,
    retry: false,
  })
  const tasks = result.data?.pages.flatMap((p) => p.items) ?? []
  const limit = personalTaskLimits[plan]
  const full = tasks.length >= limit
  return (
    <div className="content tracking-page">
      <div className="section-heading">
        <div>
          <div className="eyebrow">WORKHARD</div>
          <h1>{l('งานส่วนตัว', 'Personal tasks')}</h1>
        </div>
        <button
          className="primary-action"
          onClick={() => setEditing(true)}
          disabled={result.isError || result.isLoading || full}
        >
          {l('สร้างงาน', 'Create task')}
        </button>
      </div>
      {result.isSuccess && (
        <p role="status">
          {l('งานส่วนตัวที่สร้าง', 'Personal tasks created')}: {tasks.length}
          {result.hasNextPage ? '+' : ''} / {limit}
          {full && l(' · ถึงขีดจำกัดสมาชิกแล้ว', ' · Member limit reached')}
        </p>
      )}
      {!signedIn && (
        <p className="local-notice" role="status">
          {authNote}
        </p>
      )}
      {result.isLoading && (
        <p role="status">
          {l('กำลังโหลดจาก Firestore', 'Loading from Firestore')}
        </p>
      )}
      {result.isError && (
        <div role="alert" className="form-error">
          {l('เชื่อมต่อหรืออ่าน Firestore ไม่สำเร็จ', 'Could not read Firestore')}{' '}
          <button onClick={() => result.refetch()}>
            {l('ลองใหม่', 'Retry')}
          </button>
        </div>
      )}
      {result.isSuccess && (
        <>
          <PersonalTaskList
            tasks={tasks}
            now={now}
            onToggleProcess={async (task, processId, done) => {
              await updateTask(
                workspaceId,
                task.id,
                actor,
                {
                  type: 'process_status_changed',
                  processId,
                  text: done ? 'COMPLETED' : 'IN_PROGRESS',
                },
                (current, stamp) => {
                  const nextProcesses = current.processes.map((p) =>
                    p.id === processId
                      ? {
                        ...p,
                        status: (done ? 'COMPLETED' : 'IN_PROGRESS') as
                          | 'COMPLETED'
                          | 'IN_PROGRESS',
                        progress: done ? 100 : Math.min(p.progress, 90),
                        statusHistory: [
                          ...p.statusHistory,
                          {
                            status: (done ? 'COMPLETED' : 'IN_PROGRESS') as
                              | 'COMPLETED'
                              | 'IN_PROGRESS',
                            at: stamp,
                            actor,
                          },
                        ],
                      }
                      : p,
                  )
                  const allDone =
                    nextProcesses.length > 0 &&
                    nextProcesses.every((p) => p.status === 'COMPLETED')
                  return {
                    ...current,
                    processes: nextProcesses,
                    state: allDone ? 'CLOSED' : 'OPEN',
                    closedAt: allDone ? stamp : null,
                    updatedAt: stamp,
                  }
                },
              )
              await client.invalidateQueries({
                queryKey: ['tracking-list', workspaceId],
              })
            }}
          />
          {result.hasNextPage && (
            <div>
              <p>
                {l(
                  'สถิติแสดงเฉพาะรายการที่โหลดแล้ว',
                  'Statistics cover loaded tasks only',
                )}
              </p>
              <button
                onClick={() => result.fetchNextPage()}
                disabled={result.isFetchingNextPage}
              >
                {l('โหลดงานเพิ่ม', 'Load more tasks')}
              </button>
            </div>
          )}
        </>
      )}
      {editing && (
        <PersonalTaskCreator
          actor={actor}
          onClose={() => setEditing(false)}
          onSave={async (task) => {
            await createTask(workspaceId, task, plan)
            await client.invalidateQueries({
              queryKey: ['tracking-list', workspaceId],
            })
          }}
        />
      )}
    </div>
  )
}
