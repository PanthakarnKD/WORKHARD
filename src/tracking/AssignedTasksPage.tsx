import { useState, type CSSProperties } from 'react'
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
  FileText,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react'
import { useLocalWorkspace } from '../localWorkspace'
import { useAuth } from '../authContext'
import './tracking.css'
import { useTrackingText } from './ui'
import { useSlidingToggle } from '../lib/useSlidingToggle'
import EmptyState from '../components/EmptyState'
import Modal from '../Modal'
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
  const filterToggleRef = useSlidingToggle(filter)
  const [dueSort, setDueSort] = useState<'nearest' | 'farthest'>('nearest')
  const [search, setSearch] = useState('')
  const [confirmAction, setConfirmAction] = useState<{
    key: string
    name: string
    description: string
    roomName: string
    source: string
    due: string
    late: number
    nextStatus: 'in_progress' | 'completed'
    onConfirm: () => void
  } | null>(null)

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
        description: (process.description || project.description || '').trim(),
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
      description: '',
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

  const STATUS_ORDER: Record<NormalizedProcessStatus, number> = {
    assigned: 0,
    in_progress: 1,
    completed: 2,
  }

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
      const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
      if (statusDiff !== 0) return statusDiff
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
    assigned: entries.filter((item) => item.status === 'assigned').length,
    in_progress: entries.filter((item) => item.status === 'in_progress').length,
    completed: entries.filter((item) => item.status === 'completed').length,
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
          ref={filterToggleRef}
          className="assigned-filters sliding-toggle is-tabs"
          data-active-filter={filter}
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
        <EmptyState
          icon={<ClipboardList size={24} />}
          title={
            entries.length
              ? l('ไม่พบงานที่ตรงกับตัวกรอง', 'No matching tasks')
              : l('ยังไม่มีงานที่ได้รับมอบหมาย', 'No assigned tasks yet')
          }
          description={
            entries.length
              ? l(
                  'ลองเปลี่ยนคำค้นหาหรือรีเซ็ตตัวกรองสถานะเพื่อดูรายการงานทั้งหมดของคุณ',
                  'Try adjusting your search or resetting the status filter to view all tasks.',
                )
              : l(
                  'เมื่องานในห้อง Office ถูกมอบหมายให้คุณ รายการทั้งหมดจะมาแสดงที่นี่พร้อมกำหนดส่งและปุ่มอัปเดตสถานะ',
                  'Tasks assigned to you from any Office room will appear here with deadlines and status controls.',
                )
          }
          steps={
            entries.length
              ? undefined
              : [
                  l('เข้าห้อง Office หรือสร้างห้องใหม่', 'Join or create an Office'),
                  l('สร้างโปรเจกต์และมอบหมายผู้รับผิดชอบ', 'Create a project and assign steps'),
                  l('กดรับงานและยืนยันเมื่อทำงานสำเร็จ', 'Accept and confirm completion'),
                ]
          }
          actions={
            entries.length ? (
              <button
                type="button"
                className="secondary-button"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 15px',
                  fontSize: 13.5,
                  fontWeight: 700,
                }}
                onClick={() => {
                  setFilter('all')
                  setSearch('')
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                {l('ล้างตัวกรองทั้งหมด', 'Reset filters')}
              </button>
            ) : (
              <Link
                to="/rooms"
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
                <DoorOpen size={15} aria-hidden="true" />
                {l('ไปห้องทำงาน', 'Go to work rooms')}
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            )
          }
        />
      ) : (
        <ol className="assigned-rows" key={`${filter}-${dueSort}`}>
          {visible.map((item, index) => {
            const late = item.completed ? 0 : overdueDays(item.due)
            return (
              <li
                className={
                  `assigned-row st-${item.status}` +
                  (item.completed ? ' is-completed' : '')
                }
                style={{ '--row-i': Math.min(index, 10) } as CSSProperties}
                key={item.key}
              >
                <span
                  className={`assigned-number st-${item.status}`}
                  aria-hidden="true"
                >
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
                        onClick={() =>
                          setConfirmAction({
                            key: item.key,
                            name: item.name,
                            description: item.description,
                            roomName: item.room.name,
                            source: item.source,
                            due: item.due,
                            late,
                            nextStatus: 'in_progress',
                            onConfirm: () => item.setStatus('in_progress'),
                          })
                        }
                      >
                        <Play size={11} aria-hidden="true" />
                        {l('รับงาน', 'Accept')}
                      </button>
                    )}
                    {item.status === 'in_progress' && (
                      <button
                        type="button"
                        className="assigned-complete-pill"
                        onClick={() =>
                          setConfirmAction({
                            key: item.key,
                            name: item.name,
                            description: item.description,
                            roomName: item.room.name,
                            source: item.source,
                            due: item.due,
                            late,
                            nextStatus: 'completed',
                            onConfirm: () => item.setStatus('completed'),
                          })
                        }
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

      {confirmAction && (
        <Modal
          title={
            confirmAction.nextStatus === 'in_progress'
              ? l('ยืนยันการรับงาน', 'Confirm accept task')
              : l('ยืนยันการทำงานสำเร็จ', 'Confirm task completion')
          }
          onClose={() => setConfirmAction(null)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <div
              style={{
                display: 'grid',
                gap: 10,
                padding: '14px 16px',
                borderRadius: 14,
                background: 'var(--ui-bg)',
                border: '1px solid var(--ui-border)',
              }}
            >
              <div style={{ display: 'grid', gap: 3 }}>
                <small style={{ color: 'var(--ui-text-muted)', fontWeight: 600 }}>
                  {l('ชื่องาน', 'Task')}
                </small>
                <strong style={{ fontSize: 16, color: 'var(--navy)' }}>
                  {confirmAction.name}
                </strong>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12.5,
                    color: 'var(--deep-mint)',
                    fontWeight: 600,
                  }}
                >
                  <DoorOpen size={13} aria-hidden="true" />
                  {confirmAction.roomName}
                  {confirmAction.source ? ` · ${confirmAction.source}` : ''}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gap: 4,
                  paddingTop: 10,
                  borderTop: '1px solid var(--ui-border)',
                }}
              >
                <small
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    color: 'var(--ui-text-muted)',
                    fontWeight: 600,
                  }}
                >
                  <FileText size={13} aria-hidden="true" />
                  {l('รายละเอียด', 'Description')}
                </small>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13.5,
                    lineHeight: 1.55,
                    color: confirmAction.description
                      ? 'var(--ui-text)'
                      : 'var(--ui-text-muted)',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {confirmAction.description ||
                    l('ไม่มีรายละเอียดเพิ่มเติม', 'No additional details')}
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                  paddingTop: 10,
                  borderTop: '1px solid var(--ui-border)',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13,
                    color: 'var(--ui-text-muted)',
                    fontWeight: 600,
                  }}
                >
                  <CalendarDays size={14} aria-hidden="true" />
                  {l('กำหนดส่ง', 'Due date')}
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <strong
                    style={{
                      fontSize: 13.5,
                      color: confirmAction.late
                        ? 'var(--status-red-fg)'
                        : 'var(--navy)',
                    }}
                  >
                    {confirmAction.due || l('ยังไม่กำหนด', 'No due date')}
                  </strong>
                  {confirmAction.late > 0 && (
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 700,
                        background: 'var(--status-red-bg)',
                        color: 'var(--status-red-fg)',
                      }}
                    >
                      {l('เลยกำหนด', 'Overdue')} {confirmAction.late}{' '}
                      {l('วัน', 'days')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div
              className="modal-actions"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 4,
              }}
            >
              <button
                type="button"
                className="secondary-button"
                style={{ padding: '9px 16px', fontSize: 13.5, fontWeight: 650 }}
                onClick={() => setConfirmAction(null)}
              >
                {l('ยกเลิก', 'Cancel')}
              </button>
              <button
                type="button"
                className="primary-action"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 18px',
                  fontSize: 13.5,
                  fontWeight: 700,
                }}
                onClick={() => {
                  confirmAction.onConfirm()
                  setConfirmAction(null)
                }}
              >
                {confirmAction.nextStatus === 'in_progress' ? (
                  <>
                    <Play size={14} aria-hidden="true" />
                    {l('ยืนยันรับงาน', 'Confirm accept')}
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={14} aria-hidden="true" />
                    {l('ยืนยันงานสำเร็จ', 'Confirm complete')}
                  </>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
