import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import type { DocumentSnapshot } from 'firebase/firestore'
import { useLocalWorkspace } from '../localWorkspace'
import { useAuth } from '../authContext'
import { useLocale } from '../locale'
import { TaskEditor } from './Editors'
import Overview from './Overview'
import TaskDetail from './TaskDetail'
import { createTask, listTasks } from './service'
import { personalTaskLimits } from './personalLimits'
import { useTrackingText } from './ui'
import { useBusinessCalendar } from './calendar'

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
      people={people}
      plan={data.plan}
      signedIn={Boolean(user)}
      authNote={t('authRequiredTasks')}
    />
  )
}
function TaskList({
  workspaceId,
  actor,
  people,
  plan,
  signedIn,
  authNote,
}: {
  workspaceId: string
  actor: { id: string; name: string }
  people: { id: string; name: string }[]
  plan: 'member' | 'gold'
  signedIn: boolean
  authNote: string
}) {
  const { l } = useTrackingText()
  const client = useQueryClient()
  const calendar = useBusinessCalendar()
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
      <p className="local-notice">
        {l(
          'บันทึกงานใน Firestore ภายใต้ ID พื้นที่ทำงานของอุปกรณ์นี้ รายชื่อผู้รับผิดชอบมาจากโปรไฟล์และเพื่อนในเครื่อง',
          'Tasks are stored in Firestore under this device’s workspace ID. Assignees come from the local profile and friends.',
        )}
      </p>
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
          <details className="column-settings">
            <summary>{l('ตั้งค่าวันทำการ', 'Working-day calendar')}</summary>
            <div>
              {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                <label key={day}>
                  <input
                    type="checkbox"
                    checked={calendar.days.includes(day)}
                    onChange={(e) =>
                      calendar.update(
                        e.target.checked
                          ? [...calendar.days, day]
                          : calendar.days.filter((d) => d !== day),
                      )
                    }
                  />
                  {new Intl.DateTimeFormat(undefined, {
                    weekday: 'short',
                    timeZone: 'UTC',
                  }).format(new Date(Date.UTC(2024, 0, 7 + day)))}
                </label>
              ))}
            </div>
          </details>
          <Overview tasks={tasks} now={now} />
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
        <TaskEditor
          actor={actor}
          people={people}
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
