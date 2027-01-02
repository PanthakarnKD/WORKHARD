import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import type { DocumentSnapshot } from 'firebase/firestore'
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Circle,
  DoorOpen,
  FolderKanban,
  ListTodo,
  Sparkles,
  UserRound,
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
import { normalizeProcessStatus } from './roomScene'
import { TaskListSkeleton } from './components/Skeleton'
import EmptyState from './components/EmptyState'
import './dashboard.css'

export default function DashboardPage() {
  const { data, updateRoomScene, patchRoomProcess } = useLocalWorkspace()
  const { user, configured } = useAuth()
  const workspaceId = user?.uid ?? data.id
  const { l } = useTrackingText()
  const [today, setToday] = useState(localDate)
  const [openOfficeGroups, setOpenOfficeGroups] = useState<
    Record<string, boolean>
  >({})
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
    staleTime: 3 * 60 * 1000,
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
  const items = useMemo(
    () =>
      dashboardItems(
        data.rooms,
        workspaceId,
        personal.data?.pages.flatMap((p) => p.items) ?? [],
        user?.email ?? '',
      ),
    [data.rooms, workspaceId, personal.data?.pages, user?.email],
  )
  const resolveNickname = useEmailNicknames(
    items.flatMap((item) =>
      item.kind === 'process' ? [item.process.assigneeEmail] : [],
    ),
  )
  const groups = useMemo(() => dashboardGroups(items, today), [items, today])
  const completeCount = personal.isSuccess && !personal.hasNextPage

  // Group all active items by Office -> Project (sorted by step order)
  const officeTaskGroups = (() => {
    type ProjectBucket = {
      id: string
      name: string
      items: DashboardItem[]
    }
    type OfficeBucket = {
      id: string
      name: string
      isPersonal: boolean
      waitingCount: number
      inProgressCount: number
      totalCount: number
      projects: Map<string, ProjectBucket>
    }
    const map = new Map<string, OfficeBucket>()

    const getBucket = (id: string, name: string, isPersonal: boolean) => {
      let bucket = map.get(id)
      if (!bucket) {
        bucket = {
          id,
          name,
          isPersonal,
          waitingCount: 0,
          inProgressCount: 0,
          totalCount: 0,
          projects: new Map(),
        }
        map.set(id, bucket)
      }
      return bucket
    }

    for (const item of items) {
      if (item.kind === 'personal') {
        const bucket = getBucket(
          '__personal__',
          l('งานส่วนตัว', 'Personal tasks'),
          true,
        )
        bucket.inProgressCount += 1
        bucket.totalCount += 1
        const projKey = '__personal_list__'
        let proj = bucket.projects.get(projKey)
        if (!proj) {
          proj = { id: projKey, name: l('รายการงานส่วนตัว', 'Personal list'), items: [] }
          bucket.projects.set(projKey, proj)
        }
        proj.items.push(item)
      } else if (item.kind === 'process') {
        const bucket = getBucket(item.room.id, item.room.name, false)
        const st = normalizeProcessStatus(
          item.process.status,
          item.process.completed,
        )
        if (st === 'in_progress') bucket.inProgressCount += 1
        else bucket.waitingCount += 1
        bucket.totalCount += 1
        let proj = bucket.projects.get(item.projectId)
        if (!proj) {
          proj = { id: item.projectId, name: item.projectName, items: [] }
          bucket.projects.set(item.projectId, proj)
        }
        proj.items.push(item)
      } else {
        const bucket = getBucket(item.room.id, item.room.name, false)
        bucket.waitingCount += 1
        bucket.totalCount += 1
        const projKey = '__room_tasks__'
        let proj = bucket.projects.get(projKey)
        if (!proj) {
          proj = { id: projKey, name: l('งานทั่วไปในห้อง', 'General room tasks'), items: [] }
          bucket.projects.set(projKey, proj)
        }
        proj.items.push(item)
      }
    }

    return Array.from(map.values()).map((bucket) => ({
      ...bucket,
      projects: Array.from(bucket.projects.values()).map((proj) => ({
        ...proj,
        items: [...proj.items].sort((a, b) => {
          const ia = a.kind === 'process' ? a.index : 9999
          const ib = b.kind === 'process' ? b.index : 9999
          return ia - ib
        }),
      })),
    }))
  })()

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
              background: 'var(--soft-mint)',
              border: '1px solid var(--ui-border)',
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
                <Sparkles size={17} color="var(--deep-mint)" aria-hidden="true" />
                <strong style={{ fontSize: 15, color: 'var(--navy)' }}>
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
                  background: 'var(--pure-white)',
                  border: `1px solid ${hasProfile ? 'var(--status-green-fg)' : 'var(--ui-border)'}`,
                  fontSize: 13,
                }}
              >
                {hasProfile ? (
                  <CheckCircle2 size={16} color="var(--status-green-fg)" />
                ) : (
                  <Circle size={16} color="var(--ui-text-muted)" />
                )}
                <span style={{ fontWeight: 600, color: 'var(--ui-text)' }}>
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
                  background: 'var(--pure-white)',
                  border: `1px solid ${hasRoom ? 'var(--status-green-fg)' : 'var(--ui-border)'}`,
                  fontSize: 13,
                  textDecoration: 'none',
                  color: 'var(--ui-text)',
                  fontWeight: 600,
                }}
              >
                {hasRoom ? (
                  <CheckCircle2 size={16} color="var(--status-green-fg)" />
                ) : (
                  <Circle size={16} color="var(--ui-text-muted)" />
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
                  background: 'var(--pure-white)',
                  border: `1px solid ${hasProjectOrTask ? 'var(--status-green-fg)' : 'var(--ui-border)'}`,
                  fontSize: 13,
                  textDecoration: 'none',
                  color: 'var(--ui-text)',
                  fontWeight: 600,
                }}
              >
                {hasProjectOrTask ? (
                  <CheckCircle2 size={16} color="var(--status-green-fg)" />
                ) : (
                  <Circle size={16} color="var(--ui-text-muted)" />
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
      {personal.isLoading && (
        <TaskListSkeleton
          count={3}
          label={l('กำลังโหลดงานส่วนตัว', 'Loading personal tasks')}
        />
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
      {(groups.overdue.length > 0 || groups.soon.length > 0) && (
        <div className="dashboard-sections">
          {groups.overdue.length > 0 && (
            <section className="dashboard-section overdue-section">
              <h2>
                <AlertCircle size={20} strokeWidth={1.9} aria-hidden="true" />
                {l('งานเลยกำหนด', 'Overdue tasks')}{' '}
                <span>{groups.overdue.length}</span>
              </h2>
              <div className="dashboard-grid">
                {groups.overdue.map(renderItem)}
              </div>
            </section>
          )}
          {groups.soon.length > 0 && (
            <section className="dashboard-section">
              <h2>
                <CalendarDays size={20} strokeWidth={1.9} aria-hidden="true" />
                {l('งานที่ต้องส่งภายใน 7 วัน', 'Due within 7 days')}{' '}
                <span>{groups.soon.length}</span>
              </h2>
              <div className="dashboard-grid">{groups.soon.map(renderItem)}</div>
            </section>
          )}
        </div>
      )}
      {officeTaskGroups.length > 0 && (
        <section className="dashboard-section dashboard-other-list">
          <h2>
            <ListTodo size={20} strokeWidth={1.9} aria-hidden="true" />
            {l('รายการงานทั้งหมด', 'All tasks')}{' '}
            <span>{items.length}</span>
          </h2>
          <div className="dashboard-office-bars">
            {officeTaskGroups.map((group) => {
              const isOpen = Boolean(openOfficeGroups[group.id])
              const statusParts: Array<{
                key: string
                label: string
                tone: 'waiting' | 'progress'
              }> = []
              if (group.waitingCount > 0) {
                statusParts.push({
                  key: 'waiting',
                  label: `${l('รอรับงาน', 'Pending')} ${group.waitingCount}`,
                  tone: 'waiting',
                })
              }
              if (group.inProgressCount > 0) {
                statusParts.push({
                  key: 'progress',
                  label: `${l('กำลังดำเนินการ', 'In progress')} ${group.inProgressCount}`,
                  tone: 'progress',
                })
              }
              return (
                <div
                  key={group.id}
                  className={`dashboard-office-bar ${isOpen ? 'is-open' : ''}`}
                >
                  <button
                    type="button"
                    className="dashboard-office-bar-head"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenOfficeGroups((prev) => ({
                        ...prev,
                        [group.id]: !prev[group.id],
                      }))
                    }
                  >
                    <span className="dashboard-office-bar-icon" aria-hidden="true">
                      {group.isPersonal ? (
                        <UserRound size={18} />
                      ) : (
                        <Building2 size={18} />
                      )}
                    </span>
                    <span className="dashboard-office-bar-meta">
                      <strong>{group.name}</strong>
                      <span className="dashboard-office-bar-summary">
                        {statusParts.map((part, idx) => (
                          <span
                            key={part.key}
                            className={`dashboard-bar-status is-${part.tone}`}
                          >
                            {idx > 0 && (
                              <span className="dashboard-bar-sep" aria-hidden="true">
                                /
                              </span>
                            )}
                            <span>{part.label}</span>
                          </span>
                        ))}
                      </span>
                    </span>
                    <span className="dashboard-office-bar-right">
                      <span className="dashboard-office-bar-count">
                        {group.totalCount}
                      </span>
                      <ChevronDown
                        size={17}
                        className="dashboard-office-bar-chevron"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="dashboard-office-bar-body">
                      {group.projects.map((proj) => (
                        <div className="dashboard-project-group" key={proj.id}>
                          <div className="dashboard-project-group-head">
                            <FolderKanban size={15} aria-hidden="true" />
                            <strong>
                              {group.name} — {proj.name}
                            </strong>
                            <span>{proj.items.length}</span>
                          </div>
                          <div className="dashboard-grid">
                            {proj.items.map(renderItem)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}
      {!personal.isLoading &&
        groups.overdue.length === 0 &&
        groups.soon.length === 0 &&
        groups.later.length === 0 && (
          <EmptyState
            icon={<Sparkles size={24} />}
            title={l(
              'ยังไม่มีงานที่ต้องจัดการในตอนนี้',
              'You are all caught up!',
            )}
            description={l(
              'เริ่มต้นวางแผนงานส่วนตัวหรือสร้างห้อง Office เพื่อเชิญทีมและติดตามขั้นตอนงานแบบเรียลไทม์',
              'Start by creating a personal task or launching an Office room to collaborate with your team.',
            )}
            steps={[
              l('สร้างห้อง Office หรือโปรเจกต์แรก', 'Create an Office or project'),
              l('เพิ่มขั้นตอนงานและกำหนดส่ง', 'Add steps and due dates'),
              l('ปิดงานเพื่อสะสม +5 Gold', 'Finish work to earn +5 Gold'),
            ]}
            actions={
              <>
                <Link
                  to="/tasks/personal"
                  className="primary-action"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '9px 16px',
                    textDecoration: 'none',
                    fontSize: 13.5,
                    fontWeight: 700,
                  }}
                >
                  <ListTodo size={15} aria-hidden="true" />
                  {l('สร้างงานส่วนตัว', 'New personal task')}
                </Link>
                <Link
                  to="/rooms"
                  className="secondary-button"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '9px 16px',
                    textDecoration: 'none',
                    fontSize: 13.5,
                    fontWeight: 700,
                  }}
                >
                  <DoorOpen size={15} aria-hidden="true" />
                  {l('ไปที่ Office zone', 'Open Office zone')}
                </Link>
              </>
            }
          />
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
