import { lazy, Suspense, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import type { DocumentSnapshot } from 'firebase/firestore'
import { Crown } from 'lucide-react'
import { useLocalWorkspace } from '../localWorkspace'
import { useAuth } from '../authContext'
import { useLocale } from '../locale'
import { PersonalTaskCreator, PersonalTaskList } from './PersonalTaskUI'
import { createTask, listTasks, updateTask } from './service'
import { personalStepLimits, personalTaskLimits } from './personalLimits'
import type { TrackingTask } from './model'
import { useTrackingText } from './ui'

const GoldStoreModal = lazy(() => import('../GoldStoreModal'))

export default function TrackingPage() {
  const { taskId } = useParams()
  const { data, toggleStarPersonalTask } = useLocalWorkspace()
  const { user } = useAuth()
  const { t } = useLocale()
  const workspaceId = user?.uid ?? data.id
  const actor = {
    id: workspaceId,
    name: data.nickname || user?.displayName || user?.email || workspaceId,
  }
  return (
    <TaskList
      workspaceId={workspaceId}
      actor={actor}
      plan={data.plan}
      signedIn={Boolean(user)}
      authNote={t('authRequiredTasks')}
      initialExpandedId={taskId ?? null}
      starredIds={data.starredPersonalTaskIds}
      onToggleStar={toggleStarPersonalTask}
    />
  )
}
function TaskList({
  workspaceId,
  actor,
  plan,
  signedIn,
  authNote,
  initialExpandedId,
  starredIds,
  onToggleStar,
}: {
  workspaceId: string
  actor: { id: string; name: string }
  plan: 'member' | 'gold'
  signedIn: boolean
  authNote: string
  initialExpandedId?: string | null
  starredIds: string[]
  onToggleStar: (taskId: string) => void
}) {
  const { l } = useTrackingText()
  const client = useQueryClient()
  const [editing, setEditing] = useState<TrackingTask | 'new' | null>(null)
  const [goldStoreOpen, setGoldStoreOpen] = useState(false)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const result = useInfiniteQuery({
    queryKey: ['tracking-list', workspaceId],
    enabled: signedIn || !authNote,
    initialPageParam: undefined as DocumentSnapshot | undefined,
    queryFn: ({ pageParam }) => listTasks(workspaceId, pageParam),
    getNextPageParam: (page) => page.cursor,
    retry: false,
  })
  const tasks = (result.data?.pages.flatMap((p) => p.items) ?? []).filter(
    (item) => item.state !== 'CANCELLED',
  )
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
          onClick={() => setEditing('new')}
          disabled={result.isError || result.isLoading || full}
        >
          {l('สร้างงาน', 'Create task')}
        </button>
      </div>
      {result.isSuccess && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 12,
          }}
        >
          <p role="status" style={{ margin: 0 }}>
            {l('งานส่วนตัวที่สร้าง', 'Personal tasks created')}: {tasks.length}
            {result.hasNextPage ? '+' : ''} / {limit}
            {full && l(' · ถึงขีดจำกัดสมาชิกแล้ว', ' · Member limit reached')}
          </p>
          {full && plan !== 'gold' && (
            <button
              type="button"
              onClick={() => setGoldStoreOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 12px',
                borderRadius: 999,
                border: '1px solid #f59e0b',
                background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
                color: '#92400e',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <Crown size={13} aria-hidden="true" />
              {l('ปลดล็อก 30 งาน · Gold Member', 'Unlock 30 tasks · Gold Member')}
            </button>
          )}
        </div>
      )}
      {!signedIn && (
        <p className="local-notice" role="status">
          {authNote}
        </p>
      )}
      {result.isLoading && (
        <p role="status">{l('กำลังโหลดงาน...', 'Loading tasks...')}</p>
      )}
      {result.isError && (
        <div role="alert" className="form-error">
          {l('โหลดข้อมูลงานไม่สำเร็จ', 'Could not load tasks')}{' '}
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
            initialExpandedId={initialExpandedId}
            starredIds={starredIds}
            onToggleStar={onToggleStar}
            onEditTask={(task) => setEditing(task)}
            onDeleteTask={async (task) => {
              await updateTask(
                workspaceId,
                task.id,
                actor,
                { type: 'task_cancelled', text: 'Deleted personal task' },
                (current, stamp) => ({
                  ...current,
                  state: 'CANCELLED',
                  updatedAt: stamp,
                }),
              )
              await client.invalidateQueries({
                queryKey: ['tracking-list', workspaceId],
              })
            }}
            onChangeProcessStatus={async (task, processId, nextStatus) => {
              await updateTask(
                workspaceId,
                task.id,
                actor,
                {
                  type: 'process_status_changed',
                  processId,
                  text: nextStatus,
                },
                (current, stamp) => {
                  const nextProcesses = current.processes.map((p) =>
                    p.id === processId
                      ? {
                        ...p,
                        status: nextStatus,
                        progress:
                          nextStatus === 'COMPLETED'
                            ? 100
                            : nextStatus === 'IN_PROGRESS'
                              ? Math.max(25, Math.min(p.progress, 90))
                              : 0,
                        statusHistory: [
                          ...p.statusHistory,
                          {
                            status: nextStatus,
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
            onPostponeProcess={async (task, processId, dueDateMs, reason) => {
              await updateTask(
                workspaceId,
                task.id,
                actor,
                {
                  type: 'due_changed',
                  processId,
                  text: reason || 'Updated step due date',
                },
                (current, stamp) => ({
                  ...current,
                  processes: current.processes.map((p) =>
                    p.id === processId
                      ? {
                        ...p,
                        dueDate: dueDateMs,
                        originalDue: p.originalDue ?? p.dueDate ?? dueDateMs,
                        dueHistory: [
                          ...p.dueHistory,
                          {
                            original: p.originalDue ?? p.dueDate ?? dueDateMs,
                            previous: p.dueDate,
                            next: dueDateMs,
                            reason,
                            at: stamp,
                            actor,
                          },
                        ],
                      }
                      : p,
                  ),
                  updatedAt: stamp,
                }),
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
          initialTask={editing === 'new' ? undefined : editing}
          maxSteps={personalStepLimits[plan]}
          onRequestGold={() => {
            setEditing(null)
            setGoldStoreOpen(true)
          }}
          onClose={() => setEditing(null)}
          onSave={async (task) => {
            if (editing === 'new') {
              await createTask(workspaceId, task, plan)
            } else {
              await updateTask(
                workspaceId,
                editing.id,
                actor,
                { type: 'task_edited', text: task.name },
                (current, stamp) => {
                  const allDone =
                    task.processes.length > 0 &&
                    task.processes.every((p) => p.status === 'COMPLETED')
                  const nextState =
                    current.state === 'CANCELLED'
                      ? 'CANCELLED'
                      : allDone
                        ? 'CLOSED'
                        : 'OPEN'
                  return {
                    ...current,
                    name: task.name,
                    description: task.description,
                    dueDate: task.dueDate,
                    originalDue: current.originalDue ?? task.dueDate,
                    processes: task.processes,
                    state: nextState,
                    closedAt:
                      nextState === 'CLOSED'
                        ? (current.closedAt ?? stamp)
                        : null,
                    updatedAt: stamp,
                  }
                },
              )
            }
            await client.invalidateQueries({
              queryKey: ['tracking-list', workspaceId],
            })
          }}
        />
      )}
      {goldStoreOpen && (
        <Suspense fallback={null}>
          <GoldStoreModal
            initialTab="member"
            onClose={() => setGoldStoreOpen(false)}
          />
        </Suspense>
      )}
    </div>
  )
}
