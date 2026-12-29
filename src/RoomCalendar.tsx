import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Palmtree,
} from 'lucide-react'
import { useLocale } from './locale'
import { useEmailProfiles } from './useEmailNicknames'
import { localDate } from './roomProcessDates'
import type { RoomScene } from './roomScene'

type RoomPerson = {
  id: string
  name: string
  email?: string
}

type RoomCalTask = {
  key: string
  name: string
  assignee: string
  dueDate: string
  completed: boolean
}

type RoomCalLeave = {
  key: string
  personName: string
  reason: string
}

export default function RoomCalendar({
  roomName,
  scene,
  people,
}: {
  roomName: string
  scene: RoomScene
  people: RoomPerson[]
}) {
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const today = localDate()
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selected, setSelected] = useState(today)

  const allEmails = useMemo(() => {
    const list: string[] = []
    for (const p of people) if (p.email) list.push(p.email)
    for (const proj of scene.projects) {
      if (proj.archivedAt || proj.deletedAt) continue
      for (const proc of proj.processes) {
        if (proc.assigneeEmail) list.push(proc.assigneeEmail)
      }
    }
    return list
  }, [people, scene.projects])

  const { getProfile } = useEmailProfiles(allEmails)

  const tasksByDate = useMemo(() => {
    const map = new Map<string, RoomCalTask[]>()
    const add = (task: RoomCalTask) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) return
      const list = map.get(task.dueDate) ?? []
      list.push(task)
      map.set(task.dueDate, list)
    }
    for (const proj of scene.projects) {
      if (proj.archivedAt || proj.deletedAt) continue
      for (const proc of proj.processes) {
        const assignee = getProfile(
          proc.assigneeEmail,
          proc.assigneeName,
          proc.assigneeId,
        ).nickname
        add({
          key: `${proj.id}:${proc.id}`,
          name: `${proc.name} · ${proj.name}`,
          assignee,
          dueDate: proc.dueDate,
          completed: proc.completed,
        })
      }
    }
    for (const task of scene.tasks) {
      const person = people.find((p) => p.id === task.assignee)
      add({
        key: `task:${task.id}`,
        name: task.title,
        assignee: person?.name ?? '',
        dueDate: task.dueDate,
        completed: task.completed,
      })
    }
    return map
  }, [scene.projects, scene.tasks, people, getProfile])

  const leavesByDate = useMemo(() => {
    const map = new Map<string, RoomCalLeave[]>()
    const seen = new Set<string>()
    const addLeave = (
      email: string | undefined,
      fallbackName: string,
      id?: string,
    ) => {
      const profile = getProfile(email, fallbackName, id)
      const dedupeKey = (email?.trim().toLowerCase() || id || profile.nickname)
      if (!dedupeKey || seen.has(dedupeKey)) return
      seen.add(dedupeKey)
      for (const [dateKey, reason] of Object.entries(profile.leaveDays)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !reason) continue
        const list = map.get(dateKey) ?? []
        list.push({
          key: `${dedupeKey}:${dateKey}`,
          personName: profile.nickname,
          reason,
        })
        map.set(dateKey, list)
      }
    }
    for (const person of people) {
      addLeave(person.email, person.name, person.id)
    }
    for (const proj of scene.projects) {
      if (proj.archivedAt || proj.deletedAt) continue
      for (const proc of proj.processes) {
        addLeave(proc.assigneeEmail, proc.assigneeName, proc.assigneeId)
      }
    }
    return map
  }, [people, scene.projects, getProfile])

  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const leadingBlanks = (new Date(year, monthIndex, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  // Always render 6 weeks (42 cells) so height stays fixed across all months.
  const trailingBlanks = Math.max(0, 42 - leadingBlanks - daysInMonth)
  const weekdays =
    locale === 'th'
      ? ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา']
      : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

  const formatDateKey = (day: number) =>
    `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  const selectedTasks = tasksByDate.get(selected) ?? []
  const selectedLeaves = leavesByDate.get(selected) ?? []
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`
  const summary = useMemo(() => {
    let done = 0
    let due = 0
    let overdue = 0
    let leave = 0
    for (const [dateKey, list] of tasksByDate.entries()) {
      if (!dateKey.startsWith(monthPrefix)) continue
      for (const t of list) {
        if (t.completed) done++
        else if (dateKey < today) overdue++
        else due++
      }
    }
    for (const [dateKey, list] of leavesByDate.entries()) {
      if (dateKey.startsWith(monthPrefix)) leave += list.length
    }
    return { done, due, overdue, leave }
  }, [tasksByDate, leavesByDate, monthPrefix, today])

  return (
    <section
      className="mini-calendar room-calendar-section"
      aria-label={l(`ปฏิทินห้อง ${roomName}`, `${roomName} calendar`)}
    >
      <div className="mini-cal-header">
        <div className="mini-cal-title">
          <span className="mini-cal-icon-badge" aria-hidden="true">
            <CalendarDays size={18} />
          </span>
          <div>
            <strong>
              {l('ปฏิทินห้องทำงาน', 'Office Calendar')} ·{' '}
              {month.toLocaleDateString(locale === 'th' ? 'th-TH' : 'en-GB', {
                month: 'long',
                year: 'numeric',
              })}
            </strong>
            <small>
              {l(
                'กำหนดส่งงานและวันลาของผู้รับผิดชอบในห้องนี้',
                'Task deadlines and assignee leave days in this Office',
              )}
            </small>
          </div>
        </div>
        <div className="mini-cal-nav">
          <button
            type="button"
            className="mini-cal-nav-btn"
            aria-label={l('เดือนก่อนหน้า', 'Previous month')}
            onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="mini-cal-today"
            onClick={() => {
              const now = new Date()
              setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
              setSelected(today)
            }}
          >
            {l('วันนี้', 'Today')}
          </button>
          <button
            type="button"
            className="mini-cal-nav-btn"
            aria-label={l('เดือนถัดไป', 'Next month')}
            onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="mini-cal-body">
        <div className="mini-cal-table-wrap">
          <div className="mini-cal-grid" role="grid">
            {weekdays.map((day, idx) => (
              <div
                className={`mini-cal-weekday ${idx >= 5 ? 'is-weekend' : ''}`}
                key={day}
                role="columnheader"
              >
                {day}
              </div>
            ))}
            {Array.from({ length: leadingBlanks }, (_, i) => (
              <div
                className="mini-cal-cell-empty"
                key={`rb-${i}`}
                aria-hidden="true"
              />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1
              const key = formatDateKey(day)
              const colIndex = (leadingBlanks + i) % 7
              const items = tasksByDate.get(key) ?? []
              const leaves = leavesByDate.get(key) ?? []
              const doneCount = items.filter((t) => t.completed).length
              const overdueCount = items.filter(
                (t) => !t.completed && key < today,
              ).length
              const dueCount = items.filter(
                (t) => !t.completed && key >= today,
              ).length
              const hasAny =
                doneCount > 0 ||
                dueCount > 0 ||
                overdueCount > 0 ||
                leaves.length > 0
              return (
                <button
                  type="button"
                  key={key}
                  className={`mini-cal-day ${colIndex >= 5 ? 'is-weekend' : ''} ${key === today ? 'is-today' : ''} ${key === selected ? 'is-selected' : ''} ${leaves.length > 0 ? 'is-leave' : ''}`}
                  aria-pressed={key === selected}
                  aria-label={key}
                  onClick={() => setSelected(key)}
                >
                  <span className="mini-cal-num">{day}</span>
                  {hasAny && (
                    <span className="mini-cal-dots" aria-hidden="true">
                      {doneCount > 0 && (
                        <i className="dot-green" title={`${doneCount}`} />
                      )}
                      {dueCount > 0 && (
                        <i className="dot-blue" title={`${dueCount}`} />
                      )}
                      {overdueCount > 0 && (
                        <i className="dot-red" title={`${overdueCount}`} />
                      )}
                      {leaves.length > 0 && (
                        <i className="dot-leave" title={`${leaves.length}`} />
                      )}
                    </span>
                  )}
                </button>
              )
            })}
            {Array.from({ length: trailingBlanks }, (_, i) => (
              <div
                className="mini-cal-cell-empty"
                key={`rt-${i}`}
                aria-hidden="true"
              />
            ))}
          </div>

          <div className="mini-cal-legend">
            <span className="legend-chip green">
              <CheckCircle2 size={13} aria-hidden="true" />
              {l('เสร็จแล้ว', 'Done')} <b>{summary.done}</b>
            </span>
            <span className="legend-chip blue">
              <Clock size={13} aria-hidden="true" />
              {l('กำหนดส่ง', 'Due')} <b>{summary.due}</b>
            </span>
            <span className="legend-chip red">
              <AlertCircle size={13} aria-hidden="true" />
              {l('เลยกำหนด', 'Overdue')} <b>{summary.overdue}</b>
            </span>
            <span className="legend-chip purple">
              <Palmtree size={13} aria-hidden="true" />
              {l('วันลาผู้รับผิดชอบ', 'Assignee leave')} <b>{summary.leave}</b>
            </span>
          </div>
        </div>

        <aside className="mini-cal-detail">
          <div className="mini-cal-detail-head">
            <CalendarDays size={15} aria-hidden="true" />
            <h3>
              {new Date(`${selected}T00:00:00`).toLocaleDateString(
                locale === 'th' ? 'th-TH' : 'en-GB',
                { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
              )}
            </h3>
            {selected === today && (
              <span className="mini-cal-today-pill">{l('วันนี้', 'Today')}</span>
            )}
          </div>

          {selectedTasks.length > 0 ? (
            <ul className="mini-cal-tasks">
              {selectedTasks.map((task) => {
                const tone = task.completed
                  ? 'green'
                  : task.dueDate < today
                    ? 'red'
                    : 'blue'
                return (
                  <li key={task.key} className={`task-tone-${tone}`}>
                    <span className="task-status-icon" aria-hidden="true">
                      {task.completed ? (
                        <CheckCircle2 size={15} />
                      ) : task.dueDate < today ? (
                        <AlertCircle size={15} />
                      ) : (
                        <Clock size={15} />
                      )}
                    </span>
                    <div className="room-cal-task-copy">
                      <strong>{task.name}</strong>
                      {task.assignee && <small>{task.assignee}</small>}
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mini-cal-empty">
              {l('ไม่มีกำหนดส่งงานในวันนี้', 'No deadlines on this day')}
            </p>
          )}

          <div className="mini-cal-leave-box">
            <div className="mini-cal-notes-label">
              <Palmtree size={13} aria-hidden="true" />
              <span>{l('ผู้รับผิดชอบที่ลาวันนี้', 'On leave today')}</span>
            </div>
            {selectedLeaves.length > 0 ? (
              <ul className="room-cal-leaves">
                {selectedLeaves.map((leave) => (
                  <li key={leave.key}>
                    <strong>{leave.personName}</strong>
                    <span>{leave.reason}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mini-cal-empty">
                {l('ไม่มีผู้รับผิดชอบลางานวันนี้', 'No assignees on leave')}
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
