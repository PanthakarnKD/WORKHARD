import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpDown,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  DoorOpen,
  Play,
  Search,
} from 'lucide-react'
import { useLocalWorkspace } from '../localWorkspace'
import { useAuth } from '../authContext'
import './tracking.css'
import { useTrackingText } from './ui'
import { assignedRoomProcesses, assignedRoomTasks } from './roomAssignments'
import { overdueDays } from '../roomProcessDates'
import {
  normalizeProcessStatus,
  type NormalizedProcessStatus,
} from '../roomScene'

export default function AssignedTasksPage() {
  const { data, updateRoomScene, patchRoomProcess } = useLocalWorkspace()
  const { user } = useAuth()
  const { l } = useTrackingText()
  const [filter, setFilter] = useState<
    'all' | 'assigned' | 'in_progress' | 'completed'
  >('all')
  const [dueSort, setDueSort] = useState<'nearest' | 'farthest'>('nearest')
  const [search, setSearch] = useState('')
  const currentUserId = user?.uid ?? data.id
  const processes = assignedRoomProcesses(
    data.rooms,
    currentUserId,
    user?.email ?? '',
  )
  const tasks = assignedRoomTasks(data.rooms, currentUserId)
  const entries = [
    ...processes.map(({ room, project, process }) => {
      const normalizedStatus = normalizeProcessStatus(
        process.status,
        process.completed,
      )
      const setStatus = (nextStatus: NormalizedProcessStatus) => {
        // Concurrency-safe Firestore transaction so stale session data never overwrites teammates' steps
        void patchRoomProcess(room.id, project.id, process.id, (current) => ({
          ...current,
          completed: nextStatus === 'completed',
          status: nextStatus,
        }))
      }
      return {
        key: [room.id, project.id, process.id].join(':'),
        name: process.name,
        room,
        source: project.name,
        due: process.dueDate,
        originalDue: process.originalDue,
        completed: process.completed,
        status: normalizedStatus,
        setStatus,
        setCompleted: (completed: boolean) =>
          setStatus(completed ? 'completed' : 'in_progress'),
      }
    }),
    ...tasks.map(({ room, task }) => ({
      key: [room.id, task.id].join(':'),
      name: task.title,
      room,
      source: '',
      due: task.dueDate,
      originalDue: task.originalDue,
      completed: task.completed,
      status: (task.completed
        ? 'completed'
        : 'assigned') as NormalizedProcessStatus,
      setStatus: (nextStatus: NormalizedProcessStatus) =>
        updateRoomScene(room.id, {
          ...room.scene,
          tasks: room.scene.tasks.map((item) =>
            item.id === task.id
              ? { ...item, completed: nextStatus === 'completed' }
              : item,
          ),
        }),
      setCompleted: (completed: boolean) =>
        updateRoomScene(room.id, {
          ...room.scene,
          tasks: room.scene.tasks.map((item) =>
            item.id === task.id ? { ...item, completed } : item,
          ),
        }),
    })),
  ]
  const visible = entries
    .filter(
      (item) =>
        (filter === 'all' || item.status === filter) &&
        [item.name, item.room.name, item.source]
          .join(' ')
          .toLocaleLowerCase()
          .includes(search.trim().toLocaleLowerCase()),
    )
    .sort((a, b) => {
      const aHas = Boolean(a.due)
      const bHas = Boolean(b.due)
      if (!aHas && !bHas) return 0
      if (!aHas) return 1
      if (!bHas) return -1
      return dueSort === 'nearest'
        ? a.due.localeCompare(b.due)
        : b.due.localeCompare(a.due)
    })
  const counts = {
    all: entries.length,
    assigned: entries.filter((e) => e.status === 'assigned').length,
    in_progress: entries.filter((e) => e.status === 'in_progress').length,
    completed: entries.filter((e) => e.status === 'completed').length,
  }
  return (
    <div className="content tracking-page assigned-page">
      <div className="assigned-page-heading">
        <span className="assigned-heading-icon">
          <ClipboardList size={25} />
        </span>
        <div>
          <h1>{l('งานที่ได้รับมอบหมาย', 'Assigned tasks')}</h1>
          <p>
            {l(
              'ติดตามขั้นตอนงานจากห้องทำงานของคุณ',
              'Track your work-room assignments',
            )}
          </p>
        </div>
      </div>
      <div className="assigned-toolbar">
        <div
          className="assigned-filters"
          aria-label={l('กรองสถานะ', 'Filter status')}
        >
          {(['all', 'assigned', 'in_progress', 'completed'] as const).map(
            (value) => (
              <button
                key={value}
                type="button"
                className={`assigned-filter-pill is-${value}`}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {value === 'all'
                  ? l('ทั้งหมด', 'All')
                  : value === 'assigned'
                    ? l('รับงาน', 'Assigned')
                    : value === 'in_progress'
                      ? l('กำลังดำเนินการ', 'In progress')
                      : l('สำเร็จ', 'Completed')}{' '}
                <span>{counts[value]}</span>
              </button>
            ),
          )}
        </div>
        <div className="assigned-toolbar-right">
          <button
            type="button"
            className="assigned-sort-btn"
            aria-label={l('เรียงตามกำหนดส่ง', 'Sort by due date')}
            onClick={() =>
              setDueSort((prev) =>
                prev === 'nearest' ? 'farthest' : 'nearest',
              )
            }
          >
            <ArrowUpDown size={14} aria-hidden="true" />
            {dueSort === 'nearest'
              ? l('กำหนดใกล้ที่สุด', 'Nearest due')
              : l('กำหนดไกลที่สุด', 'Farthest due')}
          </button>
          <label className="assigned-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={l('ค้นหางานหรือห้อง', 'Search tasks or rooms')}
              aria-label={l('ค้นหางานหรือห้อง', 'Search tasks or rooms')}
            />
          </label>
        </div>
      </div>
      {visible.length === 0 ? (
        <section className="assigned-empty">
          <ClipboardList size={28} />
          <p>
            {entries.length
              ? l('ไม่พบงานที่ตรงกับตัวกรอง', 'No matching tasks')
              : l('ยังไม่มีงานที่ได้รับมอบหมาย', 'No assigned tasks yet')}
          </p>
          {!entries.length && (
            <Link to="/rooms">
              {l('ไปห้องทำงาน', 'Go to work rooms')} <ArrowUpRight size={15} />
            </Link>
          )}
        </section>
      ) : (
        <ol className="assigned-rows">
          {visible.map((item, index) => {
            const late = item.completed ? 0 : overdueDays(item.due)
            return (
              <li
                className={
                  'assigned-row' + (item.completed ? ' is-completed' : '')
                }
                key={item.key}
              >
                <span className="assigned-number" aria-hidden="true">
                  {index + 1}.
                </span>
                <div className="assigned-row-main">
                  <div className="assigned-row-title-line">
                    <strong>{item.name}</strong>
                    <span className={`process-status-current st-${item.status}`}>
                      {item.status === 'completed' ? (
                        <>
                          <CheckCircle2 size={12} aria-hidden="true" />
                          {l('สำเร็จ', 'Completed')}
                        </>
                      ) : item.status === 'in_progress' ? (
                        <>
                          <Clock3 size={12} aria-hidden="true" />
                          {l('กำลังดำเนินการ', 'In progress')}
                        </>
                      ) : (
                        <>
                          <ClipboardCheck size={12} aria-hidden="true" />
                          {l('มอบหมายงาน', 'Assigned')}
                        </>
                      )}
                    </span>
                    {item.status === 'assigned' && (
                      <button
                        type="button"
                        className="assigned-accept-pill"
                        onClick={() => item.setStatus('in_progress')}
                      >
                        <Play size={11} aria-hidden="true" />
                        {l('รับงาน', 'Accept')}
                      </button>
                    )}
                    {item.status === 'in_progress' && (
                      <button
                        type="button"
                        className="assigned-complete-pill"
                        onClick={() => item.setStatus('completed')}
                      >
                        <CheckCircle2 size={11} aria-hidden="true" />
                        {l('สำเร็จ', 'Mark completed')}
                      </button>
                    )}
                  </div>
                  <Link to={'/rooms/' + item.room.id}>
                    <DoorOpen size={15} /> {item.room.name}
                    {item.source ? ' · ' + item.source : ''}{' '}
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
                <div className={'assigned-deadline' + (late ? ' late' : '')}>
                  <CalendarDays size={17} />
                  <div>
                    <small>{l('กำหนดส่ง / Due date', 'Due date')}</small>
                    <strong>{item.due || l('ยังไม่กำหนด', 'No due date')}</strong>
                    {late > 0 && (
                      <small>
                        {l('เลยกำหนด', 'Overdue')} {late} {l('วัน', 'days')}
                      </small>
                    )}
                    {item.originalDue && item.originalDue !== item.due && (
                      <small>
                        {l('เดิม', 'Original')}: {item.originalDue}
                      </small>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
