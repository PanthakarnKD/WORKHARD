import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gift,
  NotebookPen,
  Palmtree,
  Plus,
  Trash2,
} from 'lucide-react'
import GoldCoinIcon from './components/GoldCoinIcon'
import { useLocalWorkspace } from './localWorkspace'
import { useLocale } from './locale'
import { bangkokDate, localDate } from './roomProcessDates'

type CalendarTask = {
  key: string
  name: string
  roomId: string
  roomName: string
  dueDate: string
  completed: boolean
}

export default function MiniCalendar({
  compact = false,
  onNavigate,
}: {
  compact?: boolean
  onNavigate?: () => void
}) {
  const {
    data,
    addCalendarNote,
    removeCalendarNote,
    setLeaveDay,
    removeLeaveDay,
    claimDailyReward,
  } = useLocalWorkspace()
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const [today, setToday] = useState(localDate)
  useEffect(() => {
    const timer = window.setInterval(() => setToday(localDate()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const claimToday = bangkokDate(0)
  const claimYesterday = bangkokDate(-1)
  const claimedToday = data.lastDailyClaimDate === claimToday
  const nextStreak = claimedToday
    ? data.loginStreak
    : data.lastDailyClaimDate === claimYesterday
      ? data.loginStreak + 1
      : 1
  const nextReward = nextStreak % 7 === 0 ? 30 : 5
  const [dailyNotice, setDailyNotice] = useState('')
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selected, setSelected] = useState(today)
  const [noteInput, setNoteInput] = useState('')

  const tasksByDate = useMemo(() => {
    const map = new Map<string, CalendarTask[]>()
    const add = (task: CalendarTask) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) return
      const list = map.get(task.dueDate) ?? []
      list.push(task)
      map.set(task.dueDate, list)
    }
    for (const room of data.rooms) {
      if (room.deletedAt) continue
      for (const project of room.scene.projects) {
        if (project.archivedAt || project.deletedAt) continue
        for (const process of project.processes) {
          add({
            key: `${room.id}:${project.id}:${process.id}`,
            name: `${process.name} · ${project.name}`,
            roomId: room.id,
            roomName: room.name,
            dueDate: process.dueDate,
            completed: process.completed,
          })
        }
      }
      for (const task of room.scene.tasks) {
        add({
          key: `${room.id}:${task.id}`,
          name: task.title,
          roomId: room.id,
          roomName: room.name,
          dueDate: task.dueDate,
          completed: task.completed,
        })
      }
    }
    return map
  }, [data.rooms])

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
  const selectedNotes = data.calendarNotes[selected] ?? []
  const selectedLeave = data.leaveDays[selected] ?? ''
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`
  const monthSummary = useMemo(() => {
    let done = 0
    let due = 0
    let overdue = 0
    let notes = 0
    let leave = 0
    for (const [dateKey, items] of tasksByDate.entries()) {
      if (!dateKey.startsWith(monthPrefix)) continue
      for (const item of items) {
        if (item.completed) done++
        else if (dateKey < today) overdue++
        else due++
      }
    }
    for (const [dateKey, list] of Object.entries(data.calendarNotes)) {
      if (dateKey.startsWith(monthPrefix)) notes += list.length
    }
    for (const dateKey of Object.keys(data.leaveDays)) {
      if (dateKey.startsWith(monthPrefix)) leave++
    }
    return { done, due, overdue, notes, leave }
  }, [tasksByDate, data.calendarNotes, data.leaveDays, monthPrefix, today])

  const handleAddNote = (event: FormEvent) => {
    event.preventDefault()
    if (!noteInput.trim()) return
    addCalendarNote(selected, noteInput)
    setNoteInput('')
  }

  return (
    <section
      className={`mini-calendar ${compact ? 'is-compact' : ''}`}
      aria-label={l('ปฏิทินย่อ', 'Mini calendar')}
    >
      <div className="mini-cal-header">
        <div className="mini-cal-title-group">
          <div className="mini-cal-title">
            <span className="mini-cal-icon-badge" aria-hidden="true">
              <CalendarDays size={18} />
            </span>
            <div>
              <strong>
                {month.toLocaleDateString(locale === 'th' ? 'th-TH' : 'en-GB', {
                  month: 'long',
                  year: 'numeric',
                })}
              </strong>
              {!compact && (
                <small>
                  {l('กำหนดส่งและโน้ตประชุม', 'Deadlines & meeting notes')}
                </small>
              )}
            </div>
          </div>
          {!compact && (
            <div className="mini-cal-daily-login">
              <button
                type="button"
                className={`mini-cal-daily-btn ${claimedToday ? 'is-claimed' : ''}`}
                disabled={claimedToday}
                onClick={() => {
                  const reward = claimDailyReward()
                  if (reward) {
                    setDailyNotice(`+${reward.coins} Gold!`)
                  }
                }}
              >
                {claimedToday ? (
                  <>
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>{l('รับแล้ววันนี้', 'Claimed')}</span>
                  </>
                ) : (
                  <>
                    <Gift size={14} aria-hidden="true" />
                    <span>
                      {l(`Login รายวัน +${nextReward}`, `Daily +${nextReward}`)}
                    </span>
                    <GoldCoinIcon size={15} />
                  </>
                )}
              </button>
              {dailyNotice && (
                <small className="mini-cal-daily-hint" role="status">
                  {dailyNotice}
                </small>
              )}
            </div>
          )}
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
                key={`b-${i}`}
                aria-hidden="true"
              />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1
              const key = formatDateKey(day)
              const colIndex = (leadingBlanks + i) % 7
              const items = tasksByDate.get(key) ?? []
              const doneCount = items.filter((t) => t.completed).length
              const overdueCount = items.filter(
                (t) => !t.completed && key < today,
              ).length
              const dueCount = items.filter(
                (t) => !t.completed && key >= today,
              ).length
              const noteCount = data.calendarNotes[key]?.length ?? 0
              const hasLeave = Boolean(data.leaveDays[key])
              const hasAny =
                doneCount > 0 ||
                dueCount > 0 ||
                overdueCount > 0 ||
                noteCount > 0 ||
                hasLeave
              return (
                <button
                  type="button"
                  key={key}
                  className={`mini-cal-day ${colIndex >= 5 ? 'is-weekend' : ''} ${key === today ? 'is-today' : ''} ${key === selected ? 'is-selected' : ''} ${hasLeave ? 'is-leave' : ''}`}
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
                      {noteCount > 0 && (
                        <i className="dot-note" title={`${noteCount}`} />
                      )}
                      {hasLeave && (
                        <i className="dot-leave" title={data.leaveDays[key]} />
                      )}
                    </span>
                  )}
                </button>
              )
            })}
            {Array.from({ length: trailingBlanks }, (_, i) => (
              <div
                className="mini-cal-cell-empty"
                key={`t-${i}`}
                aria-hidden="true"
              />
            ))}
          </div>

          {(monthSummary.done > 0 ||
            monthSummary.due > 0 ||
            monthSummary.overdue > 0 ||
            monthSummary.notes > 0 ||
            monthSummary.leave > 0) && (
            <div className="mini-cal-legend">
              {monthSummary.done > 0 && (
                <span className="legend-chip green">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  {l('เสร็จแล้ว', 'Done')}
                  {!compact && <b>{monthSummary.done}</b>}
                </span>
              )}
              {monthSummary.due > 0 && (
                <span className="legend-chip blue">
                  <Clock size={13} aria-hidden="true" />
                  {l('กำหนดส่ง', 'Due')}
                  {!compact && <b>{monthSummary.due}</b>}
                </span>
              )}
              {monthSummary.overdue > 0 && (
                <span className="legend-chip red">
                  <AlertCircle size={13} aria-hidden="true" />
                  {l('เลยกำหนด', 'Overdue')}
                  {!compact && <b>{monthSummary.overdue}</b>}
                </span>
              )}
              {monthSummary.notes > 0 && (
                <span className="legend-chip amber">
                  <NotebookPen size={13} aria-hidden="true" />
                  {l('ประชุม', 'Notes')}
                  {!compact && <b>{monthSummary.notes}</b>}
                </span>
              )}
              {monthSummary.leave > 0 && (
                <span className="legend-chip purple">
                  <Palmtree size={13} aria-hidden="true" />
                  {l('วันลา', 'Leave')}
                  {!compact && <b>{monthSummary.leave}</b>}
                </span>
              )}
            </div>
          )}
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
                const isDone = task.completed
                const isLate = !task.completed && task.dueDate < today
                const tone = isDone ? 'green' : isLate ? 'red' : 'blue'
                return (
                  <li key={task.key} className={`task-tone-${tone}`}>
                    <span className="task-status-icon" aria-hidden="true">
                      {isDone ? (
                        <CheckCircle2 size={15} />
                      ) : isLate ? (
                        <AlertCircle size={15} />
                      ) : (
                        <Clock size={15} />
                      )}
                    </span>
                    <Link to={`/rooms/${task.roomId}`} onClick={onNavigate}>
                      <strong>{task.name}</strong>
                      <small>{task.roomName}</small>
                    </Link>
                    <ArrowUpRight
                      className="task-arrow"
                      size={14}
                      aria-hidden="true"
                    />
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mini-cal-empty">
              {l('ไม่มีกำหนดส่งงานในวันนี้', 'No deadlines on this day')}
            </p>
          )}

          <div className="mini-cal-notes">
            <div className="mini-cal-notes-label">
              <NotebookPen size={13} aria-hidden="true" />
              <span>{l('โน้ตประชุม', 'Meeting notes')}</span>
            </div>
            {selectedNotes.map((note) => (
              <div className="mini-cal-note" key={note.id}>
                <span>{note.text}</span>
                <button
                  type="button"
                  className="mini-cal-note-del"
                  aria-label={l('ลบโน้ต', 'Delete note')}
                  onClick={() => removeCalendarNote(selected, note.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            <form className="mini-cal-note-form" onSubmit={handleAddNote}>
              <input
                value={noteInput}
                maxLength={200}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder={l('เพิ่มโน้ตประชุม…', 'Add meeting note…')}
                aria-label={l('เพิ่มโน้ตประชุม', 'Add meeting note')}
              />
              <button
                type="submit"
                className="mini-cal-add-btn"
                aria-label={l('บันทึกโน้ต', 'Save note')}
              >
                <Plus size={15} />
                {!compact && <span>{l('เพิ่ม', 'Add')}</span>}
              </button>
            </form>
          </div>

          <div className="mini-cal-leave-box">
            <div className="mini-cal-notes-label">
              <Palmtree size={13} aria-hidden="true" />
              <span>{l('วันลาส่วนตัว', 'Personal leave day')}</span>
            </div>
            {selectedLeave ? (
              <div className="mini-cal-leave-active">
                <span>{selectedLeave}</span>
                <button
                  type="button"
                  className="mini-cal-note-del"
                  aria-label={l('ลบวันลา', 'Remove leave day')}
                  onClick={() => removeLeaveDay(selected)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ) : (
              <div className="mini-cal-leave-picks">
                {[
                  { th: 'ลาพักร้อน', en: 'Vacation' },
                  { th: 'ลากิจ', en: 'Personal leave' },
                  { th: 'ลาป่วย', en: 'Sick leave' },
                ].map((opt) => (
                  <button
                    key={opt.th}
                    type="button"
                    className="mini-cal-leave-chip"
                    onClick={() => setLeaveDay(selected, opt.th)}
                  >
                    + {locale === 'th' ? opt.th : opt.en}
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
