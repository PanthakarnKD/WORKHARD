import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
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
  const [filter, setFilter] = useState<'all' | 'open' | 'completed'>('all')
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
  const visible = entries.filter(
    (item) =>
      (filter === 'all' || (filter === 'completed') === item.completed) &&
      [item.name, item.room.name, item.source]
        .join(' ')
        .toLocaleLowerCase()
        .includes(search.trim().toLocaleLowerCase()),
  )
  const counts = {
    all: entries.length,
    open: entries.filter((e) => !e.completed).length,
    completed: entries.filter((e) => e.completed).length,
  }
  return (
    <div className="content tracking-page assigned-page">
      <div className="eyebrow">WORKHARD / Assigned tasks</div>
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
          {(['all', 'open', 'completed'] as const).map((value) => (
            <button
              key={value}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {value === 'all'
                ? l('ทั้งหมด', 'All')
                : value === 'open'
                  ? l('รอทำ', 'Open')
                  : l('เสร็จแล้ว', 'Completed')}{' '}
              <span>{counts[value]}</span>
            </button>
          ))}
        </div>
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
                <label className="assigned-check">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={(e) => item.setCompleted(e.target.checked)}
                    aria-label={
                      l('ทำเครื่องหมายเสร็จ', 'Mark completed') + ': ' + item.name
                    }
                  />
                </label>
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
