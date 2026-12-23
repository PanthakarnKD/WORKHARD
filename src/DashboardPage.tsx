import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import type { DocumentSnapshot } from 'firebase/firestore'
import {
  AlertCircle,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Coins,
  DoorOpen,
  Gift,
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

export default function DashboardPage() {
  const { data, updateRoomScene, claimDailyReward } = useLocalWorkspace()
  const { user } = useAuth()
  const workspaceId = user?.uid ?? data.id
  const { l } = useTrackingText()
  const [today, setToday] = useState(localDate)
  const [dailyNotice, setDailyNotice] = useState('')
  const claimedToday = data.lastDailyClaimDate === today
  const nextStreak = claimedToday ? data.loginStreak : data.loginStreak + 1
  const nextReward = nextStreak % 7 === 0 ? 50 : 10
  useEffect(() => {
    const timer = window.setInterval(() => setToday(localDate()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  const personal = useInfiniteQuery({
    queryKey: ['tracking-list', workspaceId],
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
    data.id,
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
    const scene = item.room.scene
    if (item.kind === 'process') {
      updateRoomScene(item.room.id, {
        ...scene,
        projects: scene.projects.map((project) =>
          project.id === item.projectId
            ? {
              ...project,
              processes: project.processes.map((p) =>
                p.id === next.id ? next : p,
              ),
            }
            : project,
        ),
      })
    } else {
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
      <section className="daily-reward-bar" aria-label="Daily login reward">
        <div className="daily-reward-info">
          <span className="daily-reward-icon" aria-hidden="true">
            <Gift size={20} />
          </span>
          <div>
            <strong>
              {l('รางวัล Login รายวัน', 'Daily Login Reward')} ·{' '}
              <span className="daily-coin-chip">
                <Coins size={14} aria-hidden="true" /> {data.goldCoins} Gold
              </span>
            </strong>
            <small>
              {l(
                `สะสมต่อเนื่อง ${data.loginStreak} วัน · รับ 10 Gold/วัน และทุกวันที่ 7 รับ 50 Gold`,
                `Streak: ${data.loginStreak} days · 10 Gold/day, 50 Gold every 7th day`,
              )}
            </small>
          </div>
        </div>
        <div className="daily-reward-action">
          {dailyNotice && <span role="status">{dailyNotice}</span>}
          <button
            type="button"
            className="gold-upgrade-btn"
            disabled={claimedToday}
            onClick={() => {
              const reward = claimDailyReward()
              if (reward) {
                setDailyNotice(
                  l(
                    `รับแล้ว +${reward.coins} Gold!`,
                    `Claimed +${reward.coins} Gold!`,
                  ),
                )
              }
            }}
          >
            <Coins size={14} aria-hidden="true" />
            {claimedToday
              ? l('รับแล้ววันนี้', 'Claimed today')
              : l(`รับ +${nextReward} Gold`, `Claim +${nextReward} Gold`)}
          </button>
        </div>
      </section>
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
