import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import type { DocumentSnapshot } from 'firebase/firestore'
import {
  AlertCircle,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  DoorOpen,
  Sparkles,
  X,
} from 'lucide-react'
import { useLocalWorkspace } from './localWorkspace'
import { useAuth } from './authContext'
import { useEmailNicknames } from './useEmailNicknames'
import MiniCalendar from './MiniCalendar'
import { useTrackingText } from './tracking/ui'
import { listTasks } from './tracking/service'
import {
  dashboardGroups,
  dashboardItems,
  type DashboardItem,
} from './dashboardData'
import RoomProcessCard from './RoomProcessCard'
import { localDate, overdueDays, type RoomProcess } from './roomProcessDates'
import './dashboard.css'

export default function DashboardPage() {
  const { data, updateRoomScene, patchRoomProcess } = useLocalWorkspace()
  const { user, configured } = useAuth()
  const workspaceId = user?.uid ?? data.id
  const { l } = useTrackingText()
  const [today, setToday] = useState(localDate)
  const [checklistDismissed, setChecklistDismissed] = useState(() => {
    try {
      return localStorage.getItem('workhard-onboarding-dismissed') === '1'
    } catch {
      return false
    }
  })
  useEffect(() => {
    const timer = window.setInterval(() => setToday(localDate()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  const personal = useInfiniteQuery({
    queryKey: ['tracking-list', workspaceId],
    enabled: Boolean(user) || !configured,
    initialPageParam: undefined as DocumentSnapshot | undefined,
    queryFn: ({ pageParam }) => listTasks(workspaceId, pageParam),
    getNextPageParam: (page) => page.cursor,
    retry: false,
    staleTime: 30000,
  })
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = personal
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
      void fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])
  const items = dashboardItems(
    data.rooms,
    workspaceId,
    personal.data?.pages.flatMap((p) => p.items) ?? [],
    user?.email ?? '',
  )
  const resolveNickname = useEmailNicknames(
    items.flatMap((item) =>
      item.kind === 'process' ? [item.process.assigneeEmail] : [],
    ),
  )
  const groups = dashboardGroups(items, today)
  const completeCount = personal.isSuccess && !personal.hasNextPage

  function saveRoomItem(
    item: Exclude<DashboardItem, { kind: 'personal' }>,
    next: RoomProcess,
  ) {
    if (item.kind === 'process') {
      // Concurrency-safe Firestore transaction: never clobbers teammates' edits made since cold load!
      void patchRoomProcess(item.room.id, item.projectId, next.id, () => next)
    } else {
      const scene = item.room.scene
      updateRoomScene(item.room.id, {
        ...scene,
        tasks: scene.tasks.map((task) =>
          task.id === item.task.id
            ? {
              ...task,
              completed: next.completed,
              dueDate: next.dueDate,
              originalDue: next.originalDue,
              deadlineChanges: next.deadlineChanges,
              updates: next.updates,
            }
            : task,
        ),
      })
    }
  }
  const renderItem = (item: DashboardItem) => {
    if (item.kind === 'personal') {
      const late = overdueDays(item.due, today)
      return (
        <article
          className={'dashboard-item personal ' + (late ? 'late' : '')}
          key={item.key}
        >
          <Link to={'/tasks/' + item.taskId}>{item.name}</Link>
          <small>
            <CalendarDays size={15} aria-hidden="true" />{' '}
            {item.due || l('ไม่มีกำหนดส่ง / No due date', 'No due date')}
          </small>
          {late > 0 && (
            <strong className="process-late">
              {l('เลยกำหนด', 'Overdue')} {late} {l('วัน', 'days')}
            </strong>
          )}
        </article>
      )
    }
    const process: RoomProcess =
      item.kind === 'process'
        ? item.process
        : {
          ...item.task,
          name: item.task.title,
          assigneeId: item.task.assignee,
          assigneeEmail:
            item.task.assignee === 'owner'
              ? (user?.email ?? '')
              : (data.friends.find((f) => f.id === item.task.assignee)?.email ??
                ''),
          assigneeName:
            item.task.assignee === 'owner'
              ? data.nickname || l('เจ้าของห้อง', 'Room owner')
              : (data.friends.find((f) => f.id === item.task.assignee)
                ?.nickname ?? data.id),
        }
    return (
      <div className="dashboard-room-item" key={item.key}>
        <Link to={'/rooms/' + item.room.id}>
          <DoorOpen size={16} aria-hidden="true" />
          {item.room.name}
          {item.kind === 'process' ? ' · ' + item.projectName : ''} →
        </Link>
        <RoomProcessCard
          compact
          process={process}
          assigneeDisplayName={
            item.kind === 'process'
              ? resolveNickname(
                item.process.assigneeEmail,
                item.process.assigneeName,
                item.process.assigneeId,
              )
              : undefined
          }
          index={item.kind === 'process' ? item.index : 0}
          onChange={(next) => saveRoomItem(item, next)}
        />
      </div>
    )
  }
  return (
    <div className="content dashboard-page">
      <div className="eyebrow">WORKHARD / Dashboard</div>
      <h1>Dashboard</h1>
      {(() => {
        const hasProfile = Boolean(data.nickname.trim()) && data.profileSetupDone
        const hasRoom = data.rooms.some((r) => !r.deletedAt)
        const hasProjectOrTask =
          items.length > 0 ||
          data.rooms.some((r) => r.scene.projects.length > 0)
        const doneCount = [hasProfile, hasRoom, hasProjectOrTask].filter(Boolean).length
        if (checklistDismissed || doneCount === 3) return null
        return (
          <section
            aria-label={l('เริ่มต้นใช้งาน WORKHARD', 'Quick Start Checklist')}
            style={{
              marginBottom: 18,
              padding: '16px 18px',
              borderRadius: 16,
              background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)',
              border: '1px solid #bfdbfe',
              display: 'grid',
              gap: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={17} color="#2563eb" aria-hidden="true" />
                <strong style={{ fontSize: 15, color: '#0f172a' }}>
                  {l(
                    `เริ่มต้นใช้งาน WORKHARD (${doneCount}/3)`,
                    `Get Started with WORKHARD (${doneCount}/3)`,
                  )}
                </strong>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label={l('ซ่อนรายการเริ่มต้น', 'Dismiss checklist')}
                onClick={() => {
                  setChecklistDismissed(true)
                  try {
                    localStorage.setItem('workhard-onboarding-dismissed', '1')
                  } catch {
                    // ignore
                  }
                }}
              >
                <X size={15} />
              </button>
            </div>
            <div
              style={{
                display: 'grid',
                gap: 8,
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 11,
                  background: '#ffffff',
                  border: `1px solid ${hasProfile ? '#86efac' : '#e2e8f0'}`,
                  fontSize: 13,
                }}
              >
                {hasProfile ? (
                  <CheckCircle2 size={16} color="#16a34a" />
                ) : (
                  <Circle size={16} color="#94a3b8" />
                )}
                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                  {l('1. ตั้งชื่อเล่น & แต่งตัวละคร 3D', '1. Set profile & 3D avatar')}
                </span>
              </div>
              <Link
                to="/rooms"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 11,
                  background: '#ffffff',
                  border: `1px solid ${hasRoom ? '#86efac' : '#e2e8f0'}`,
                  fontSize: 13,
                  textDecoration: 'none',
                  color: '#1e293b',
                  fontWeight: 600,
                }}
              >
                {hasRoom ? (
                  <CheckCircle2 size={16} color="#16a34a" />
                ) : (
                  <Circle size={16} color="#94a3b8" />
                )}
                <span>
                  {l('2. สร้างหรือเข้าห้อง Office แรก →', '2. Create or join an Office →')}
                </span>
              </Link>
              <Link
                to="/tasks/personal"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 11,
                  background: '#ffffff',
                  border: `1px solid ${hasProjectOrTask ? '#86efac' : '#e2e8f0'}`,
                  fontSize: 13,
                  textDecoration: 'none',
                  color: '#1e293b',
                  fontWeight: 600,
                }}
              >
                {hasProjectOrTask ? (
                  <CheckCircle2 size={16} color="#16a34a" />
                ) : (
                  <Circle size={16} color="#94a3b8" />
                )}
                <span>
                  {l('3. สร้างโปรเจกต์หรืองานแรก →', '3. Create your first project/task →')}
                </span>
              </Link>
            </div>
          </section>
        )
      })()}
      <MiniCalendar />
      <div className="dashboard-stats">
        <section>
          <span className="dashboard-stat-icon blue">
            <ClipboardList size={23} />
          </span>
          <div>
            <small>{l('งานที่ต้องทำ / Tasks', 'Tasks to do')}</small>
            <strong>
              {items.length}
              {personal.isLoading || personal.isError || personal.hasNextPage
                ? '+'
                : ''}
            </strong>
          </div>
        </section>
        <section>
          <span className="dashboard-stat-icon coral">
            <CalendarDays size={23} />
          </span>
          <div>
            <small>
              {l('กำหนดส่งใกล้ที่สุด / Nearest deadline', 'Nearest deadline')}
            </small>
            {groups.nearest ? (
              <>
                <strong className="dashboard-nearest">
                  {groups.nearest.name}
                </strong>
                <small className="dashboard-date">
                  <CalendarDays size={14} aria-hidden="true" />{' '}
                  {groups.nearest.due}
                </small>
              </>
            ) : (
              <strong>—</strong>
            )}
          </div>
        </section>
        <section>
          <span className="dashboard-stat-icon yellow">
            <CalendarClock size={23} />
          </span>
          <div>
            <small>
              {l('ใกล้ครบกำหนด 7 วัน / Next 7 days', 'Due within 7 days')}
            </small>
            <strong>{groups.soon.length}</strong>
          </div>
        </section>
      </div>
      {personal.isLoading && (
        <p role="status">{l('กำลังโหลดงานส่วนตัว', 'Loading personal tasks')}</p>
      )}
      {personal.isError && (
        <p role="alert" className="local-notice">
          {l(
            'โหลดงานส่วนตัวไม่สำเร็จ ตัวเลขอาจไม่ครบ',
            'Personal tasks could not be loaded. Counts may be incomplete.',
          )}{' '}
          <button onClick={() => personal.refetch()}>
            {l('ลองใหม่', 'Retry')}
          </button>
        </p>
      )}
      <div className="dashboard-sections">
        <section className="dashboard-section overdue-section">
          <h2>
            <AlertCircle size={21} aria-hidden="true" />
            {l('งานเลยกำหนด / Overdue', 'Overdue tasks')}{' '}
            <span>{groups.overdue.length}</span>
          </h2>
          {groups.overdue.length ? (
            <div className="dashboard-grid">
              {groups.overdue.map(renderItem)}
            </div>
          ) : (
            <p>{l('ไม่มีงานเลยกำหนดที่แสดงได้', 'No overdue tasks to show')}</p>
          )}
        </section>
        <section className="dashboard-section">
          <h2>
            <CalendarDays size={21} aria-hidden="true" />
            {l('กำหนดส่ง 7 วัน / Next 7 days', 'Due in the next 7 days')}{' '}
            <span>{groups.soon.length}</span>
          </h2>
          {groups.soon.length ? (
            <div className="dashboard-grid">{groups.soon.map(renderItem)}</div>
          ) : (
            <p>{l('ยังไม่มีงานใกล้ครบกำหนด', 'No upcoming deadlines')}</p>
          )}
        </section>
      </div>
      {groups.later.length > 0 && (
        <details className="dashboard-section">
          <summary>
            {l(
              'งานอื่นและงานไม่มีกำหนดส่ง / Other tasks',
              'Other tasks and tasks without a due date',
            )}{' '}
            ({groups.later.length})
          </summary>
          <div className="dashboard-grid">{groups.later.map(renderItem)}</div>
        </details>
      )}
      {personal.hasNextPage && (
        <button
          onClick={() => personal.fetchNextPage()}
          disabled={personal.isFetchingNextPage}
        >
          {l('โหลดงานเพิ่ม', 'Load more tasks')}
        </button>
      )}
      {!completeCount && personal.hasNextPage && (
        <p>{l('แสดงข้อมูลจากรายการที่โหลดแล้ว', 'Showing loaded tasks only')}</p>
      )}
    </div>
  )
}
