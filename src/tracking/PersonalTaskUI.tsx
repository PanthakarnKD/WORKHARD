import {
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
} from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  GripVertical,
  Layers3,
  Plus,
  Trash2,
} from 'lucide-react'
import Modal from '../Modal'
import { localDate } from '../roomProcessDates'
import {
  progress as taskProgress,
  trackingId,
  type Actor,
  type TrackingProcess,
  type TrackingTask,
} from './model'
import { useTrackingText } from './ui'

type DraftStep = {
  id: string
  name: string
  dueDate: string
}

const STEP_THEMES = [
  'blue',
  'emerald',
  'amber',
  'violet',
  'rose',
  'cyan',
] as const

function toStamp(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d, 23, 59, 59).getTime()
}

function formatThaiDue(stamp: number | null): string {
  if (stamp === null) return ''
  const d = new Date(stamp)
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

function newDraftStep(): DraftStep {
  return { id: trackingId(), name: '', dueDate: '' }
}

function InlineCalendarPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (next: string) => void
}) {
  const { l } = useTrackingText()
  const today = localDate()
  const [month, setMonth] = useState(() => {
    const base = /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T00:00:00`)
      : new Date()
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const leadingBlanks = (new Date(year, monthIndex, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const trailingBlanks = Math.max(0, 42 - leadingBlanks - daysInMonth)
  const weekdays = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา']
  const formatKey = (day: number) =>
    `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  return (
    <div className="proj-inline-cal">
      <div className="proj-inline-cal-head">
        <span className="proj-inline-cal-title">
          <CalendarDays size={15} aria-hidden="true" />
          {month.toLocaleDateString('th-TH', {
            month: 'long',
            year: 'numeric',
          })}
        </span>
        <div className="proj-inline-cal-nav">
          <button
            type="button"
            aria-label={l('เดือนก่อนหน้า', 'Previous month')}
            onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            aria-label={l('เดือนถัดไป', 'Next month')}
            onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <div className="proj-inline-cal-grid">
        {weekdays.map((wd) => (
          <span className="proj-inline-cal-wd" key={wd}>
            {wd}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <span key={`ptb-${i}`} aria-hidden="true" />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1
          const key = formatKey(day)
          return (
            <button
              key={key}
              type="button"
              className={`proj-inline-cal-day ${key === today ? 'is-today' : ''} ${key === value ? 'is-selected' : ''}`}
              aria-pressed={key === value}
              aria-label={key}
              onClick={() => onChange(key)}
            >
              {day}
            </button>
          )
        })}
        {Array.from({ length: trailingBlanks }, (_, i) => (
          <span key={`ptt-${i}`} aria-hidden="true" />
        ))}
      </div>
      <div className="proj-inline-cal-foot">
        <small>
          {value
            ? `${l('เลือกแล้ว', 'Selected')}: ${value}`
            : l('ยังไม่ระบุกำหนดส่ง', 'No due date set')}
        </small>
        <button
          type="button"
          className={`proj-no-due-btn ${!value ? 'is-active' : ''}`}
          aria-pressed={!value}
          onClick={() => onChange('')}
        >
          {l('ไม่มีกำหนดส่ง', 'No due date')}
        </button>
      </div>
    </div>
  )
}

export function PersonalTaskCreator({
  actor,
  onClose,
  onSave,
}: {
  actor: Actor
  onClose: () => void
  onSave: (task: TrackingTask) => Promise<void>
}) {
  const { l } = useTrackingText()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [steps, setSteps] = useState<DraftStep[]>(() => [newDraftStep()])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map())
  const prevPositions = useRef<Map<string, number> | null>(null)
  const savedScrollLeft = useRef<number | null>(null)

  const capturePositions = () => {
    savedScrollLeft.current = board.current?.scrollLeft ?? null
    const map = new Map<string, number>()
    cardRefs.current.forEach((el, id) => {
      map.set(id, el.getBoundingClientRect().left)
    })
    prevPositions.current = map
  }

  useLayoutEffect(() => {
    const prev = prevPositions.current
    if (!prev) return
    prevPositions.current = null
    if (board.current && savedScrollLeft.current !== null) {
      board.current.scrollLeft = savedScrollLeft.current
      savedScrollLeft.current = null
    }
    cardRefs.current.forEach((el, id) => {
      const oldLeft = prev.get(id)
      if (oldLeft === undefined) return
      const newLeft = el.getBoundingClientRect().left
      const dx = oldLeft - newLeft
      if (Math.abs(dx) < 1) return
      el.style.transition = 'none'
      el.style.transform = `translateX(${dx}px)`
      requestAnimationFrame(() => {
        el.style.transition = 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)'
        el.style.transform = 'translateX(0)'
      })
    })
  }, [steps])

  const updateStep = (id: string, patch: Partial<DraftStep>) =>
    setSteps((items) =>
      items.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    )

  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= steps.length) return
    capturePositions()
    setSteps((items) => {
      const next = [...items]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const reorder = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return
    capturePositions()
    setSteps((items) => {
      const next = [...items]
      const [moved] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, moved)
      return next
    })
  }

  return (
    <Modal
      title={l('สร้างงาน', 'Create task')}
      onClose={onClose}
      hideClose
      headerActions={
        <div className="form-actions project-editor-top-actions">
          <button type="button" onClick={onClose} disabled={busy}>
            {l('ยกเลิก', 'Cancel')}
          </button>
          <button
            className="primary-action"
            type="submit"
            form="personal-task-form"
            disabled={busy}
          >
            {busy ? l('กำลังบันทึก...', 'Saving...') : l('บันทึก', 'Save')}
          </button>
        </div>
      }
    >
      <form
        id="personal-task-form"
        className="project-editor"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!name.trim()) {
            setError(l('กรุณากรอกชื่องาน', 'Please enter a task name'))
            return
          }
          setBusy(true)
          setError('')
          try {
            const now = Date.now()
            const dueStamp = toStamp(dueDate)
            const validProcesses: TrackingProcess[] = steps
              .filter((s) => s.name.trim())
              .map((s) => {
                const pDue = toStamp(s.dueDate)
                return {
                  id: s.id,
                  name: s.name.trim(),
                  description: '',
                  priority: 'MEDIUM',
                  startDate: null,
                  dueDate: pDue,
                  originalDue: pDue,
                  estimateMinutes: 0,
                  weight: 1,
                  progress: 0,
                  mode: 'SEQUENTIAL',
                  dependencies: [],
                  delayCause: 'UNKNOWN',
                  checklist: [],
                  notes: '',
                  attachments: [],
                  status: 'NOT_STARTED',
                  statusHistory: [
                    { status: 'NOT_STARTED', at: now, actor },
                  ],
                  assignments: [
                    { people: [actor], at: now, actor, reason: '' },
                  ],
                  dueHistory: [],
                }
              })
            const task: TrackingTask = {
              id: `WH-T-${trackingId()}`,
              name: name.trim(),
              description: description.trim(),
              project: '',
              department: '',
              priority: 'MEDIUM',
              createdBy: actor,
              createdAt: now,
              updatedAt: now,
              startDate: null,
              dueDate: dueStamp,
              originalDue: dueStamp,
              state: 'OPEN',
              closedAt: null,
              tags: [],
              watchers: [],
              notes: '',
              attachments: [],
              processes: validProcesses,
              dueHistory: [],
            }
            await onSave(task)
            onClose()
          } catch {
            setError(
              l('บันทึกงานไม่สำเร็จ กรุณาลองใหม่', 'Could not save task'),
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        {error && (
          <p role="alert" className="form-error project-editor-error">
            {error}
          </p>
        )}

        <div className="project-meta-split">
          <div className="project-meta-fields">
            <label>
              {l('ชื่องาน', 'Task name')}
              <input
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={l('เช่น งานตรวจสอบ เครน', 'e.g. Crane inspection')}
              />
            </label>
            <label>
              {l('รายละเอียด', 'Description')}
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={l(
                  'รายละเอียดเพิ่มเติมของงานนี้...',
                  'Brief description of this task...',
                )}
              />
            </label>
          </div>
          <div className="project-meta-cal">
            <span className="project-meta-cal-label">
              {l('กำหนดส่งงาน', 'Task due date')}
            </span>
            <InlineCalendarPicker value={dueDate} onChange={setDueDate} />
          </div>
        </div>

        <section className="process-editor-section">
          <div className="process-editor-head-row">
            <h3>
              <Layers3 size={17} aria-hidden="true" />
              {l('ขั้นตอนการทำงาน', 'Work processes')} ({steps.length})
            </h3>
          </div>

          <div className="process-editor-board" ref={board}>
            {steps.map((step, index) => {
              const theme = STEP_THEMES[index % STEP_THEMES.length]
              return (
                <fieldset
                  className={`project-process-editor personal-step-editor step-theme-${theme} ${dragIndex === index ? 'is-dragging' : ''} ${dragOverIndex === index && dragIndex !== index ? 'is-drag-over' : ''}`}
                  key={step.id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(step.id, el)
                    else cardRefs.current.delete(step.id)
                  }}
                  onDragOver={(e: DragEvent) => {
                    e.preventDefault()
                    if (dragOverIndex !== index) setDragOverIndex(index)
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === index) setDragOverIndex(null)
                  }}
                  onDrop={(e: DragEvent) => {
                    e.preventDefault()
                    if (dragIndex !== null && dragIndex !== index) {
                      reorder(dragIndex, index)
                    }
                    setDragIndex(null)
                    setDragOverIndex(null)
                  }}
                >
                  <div
                    className="step-card-header"
                    draggable
                    title={l('ลากเพื่อสลับลำดับ', 'Drag to reorder')}
                    onDragStart={(e: DragEvent) => {
                      setDragIndex(index)
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', String(index))
                      const cardEl = cardRefs.current.get(step.id)
                      if (cardEl && e.dataTransfer.setDragImage) {
                        const rect = cardEl.getBoundingClientRect()
                        e.dataTransfer.setDragImage(
                          cardEl,
                          Math.max(0, e.clientX - rect.left),
                          Math.max(0, e.clientY - rect.top),
                        )
                      }
                    }}
                    onDragEnd={() => {
                      setDragIndex(null)
                      setDragOverIndex(null)
                    }}
                  >
                    <GripVertical size={16} aria-hidden="true" />
                    <span className="step-card-badge">
                      {l('ขั้นตอน', 'Process')} {index + 1}
                    </span>
                  </div>

                  <label>
                    {l('ชื่อขั้นตอน', 'Process name')}
                    <input
                      value={step.name}
                      onChange={(e) =>
                        updateStep(step.id, { name: e.target.value })
                      }
                      placeholder={l(
                        'เช่น ตรวจสอบสลิง / ทดสอบโหลด',
                        'e.g. Check wire / Load test',
                      )}
                    />
                  </label>

                  <div className="step-due-group">
                    <label>
                      <span className="step-field-label">
                        <CalendarDays size={13} aria-hidden="true" />
                        {l('กำหนดส่งของขั้นตอน', 'Process due date')}
                      </span>
                      <input
                        type="date"
                        value={step.dueDate}
                        onChange={(e) =>
                          updateStep(step.id, { dueDate: e.target.value })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      className={`step-clear-due-btn ${!step.dueDate ? 'is-active' : ''}`}
                      aria-pressed={!step.dueDate}
                      onClick={() => updateStep(step.id, { dueDate: '' })}
                    >
                      {l('ไม่มีกำหนดส่ง', 'No due date')}
                    </button>
                  </div>

                  <div className="project-editor-actions">
                    <button
                      type="button"
                      className="step-nav-btn"
                      aria-label={l('เลื่อนซ้าย', 'Move left')}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowLeft size={16} />
                    </button>
                    <button
                      type="button"
                      className="step-del-btn"
                      aria-label={l('ลบขั้นตอน', 'Remove process')}
                      disabled={steps.length === 1}
                      onClick={() =>
                        setSteps(steps.filter((s) => s.id !== step.id))
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                    <button
                      type="button"
                      className="step-nav-btn"
                      aria-label={l('เลื่อนขวา', 'Move right')}
                      disabled={index === steps.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </fieldset>
              )
            })}

            <button
              type="button"
              className="step-ghost-add-card personal-step-ghost"
              onClick={() => {
                setSteps((items) => [...items, newDraftStep()])
                requestAnimationFrame(() => {
                  if (board.current)
                    board.current.scrollLeft = board.current.scrollWidth
                })
              }}
            >
              <span className="step-ghost-add-inner">
                <span className="step-ghost-plus" aria-hidden="true">
                  <Plus size={22} />
                </span>
                <strong>{l('เพิ่มขั้นตอน', 'Add process')}</strong>
              </span>
            </button>
          </div>
        </section>
      </form>
    </Modal>
  )
}

export function PersonalTaskList({
  tasks,
  now,
  onToggleProcess,
}: {
  tasks: TrackingTask[]
  now: number
  onToggleProcess: (
    task: TrackingTask,
    processId: string,
    done: boolean,
  ) => Promise<void>
}) {
  const { l } = useTrackingText()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const totalCount = tasks.length
  const completedCount = tasks.filter(
    (t) =>
      t.state === 'CLOSED' ||
      (t.processes.length > 0 &&
        t.processes.every((p) => p.status === 'COMPLETED')),
  ).length
  const overdueCount = tasks.filter(
    (t) =>
      t.state === 'OPEN' &&
      !(
        t.processes.length > 0 &&
        t.processes.every((p) => p.status === 'COMPLETED')
      ) &&
      ((t.dueDate !== null && t.dueDate < now) ||
        t.processes.some(
          (p) =>
            p.status !== 'COMPLETED' && p.dueDate !== null && p.dueDate < now,
        )),
  ).length
  const activeCount = Math.max(0, totalCount - completedCount)

  return (
    <div className="ptask-container">
      {/* Summary Strip */}
      <div className="ptask-summary-grid">
        <article className="ptask-stat-card blue">
          <span className="ptask-stat-icon" aria-hidden="true">
            <ClipboardList size={20} />
          </span>
          <div>
            <small>{l('งานทั้งหมด', 'Total tasks')}</small>
            <strong>{totalCount}</strong>
          </div>
        </article>
        <article className="ptask-stat-card amber">
          <span className="ptask-stat-icon" aria-hidden="true">
            <Clock size={20} />
          </span>
          <div>
            <small>{l('กำลังทำ', 'In progress')}</small>
            <strong>{activeCount}</strong>
          </div>
        </article>
        <article className="ptask-stat-card green">
          <span className="ptask-stat-icon" aria-hidden="true">
            <CheckCircle2 size={20} />
          </span>
          <div>
            <small>{l('เสร็จแล้ว', 'Completed')}</small>
            <strong>{completedCount}</strong>
          </div>
        </article>
        <article className="ptask-stat-card red">
          <span className="ptask-stat-icon" aria-hidden="true">
            <AlertCircle size={20} />
          </span>
          <div>
            <small>{l('เลยกำหนด', 'Overdue')}</small>
            <strong>{overdueCount}</strong>
          </div>
        </article>
      </div>

      {/* Accordion Task List */}
      {tasks.length === 0 ? (
        <div className="ptask-empty">
          <ClipboardList size={30} aria-hidden="true" />
          <p>
            {l(
              'ยังไม่มีงานส่วนตัว กดปุ่ม "สร้างงาน" เพื่อเริ่มต้นได้เลย',
              'No personal tasks yet. Click "Create task" to get started.',
            )}
          </p>
        </div>
      ) : (
        <div className="ptask-list">
          {tasks.map((task, idx) => {
            const isOpen = expandedId === task.id
            const doneSteps = task.processes.filter(
              (p) => p.status === 'COMPLETED',
            ).length
            const pct = taskProgress(task)
            const isAllDone =
              task.state === 'CLOSED' ||
              (task.processes.length > 0 &&
                doneSteps === task.processes.length)
            const isLate =
              !isAllDone && task.dueDate !== null && task.dueDate < now

            return (
              <article
                key={task.id}
                className={`ptask-item ${isOpen ? 'is-open' : ''} ${isAllDone ? 'is-done' : isLate ? 'is-late' : ''}`}
              >
                <button
                  type="button"
                  className="ptask-row-btn"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedId(isOpen ? null : task.id)}
                >
                  <span className="ptask-row-main">
                    <span className="ptask-num">{idx + 1}.</span>
                    <strong className="ptask-title">{task.name}</strong>
                    {task.processes.length > 0 && (
                      <span
                        className={`ptask-progress-chip ${isAllDone ? 'is-done' : ''}`}
                      >
                        {doneSteps}/{task.processes.length} · {pct}%
                      </span>
                    )}
                  </span>
                  <span className="ptask-row-right">
                    <span
                      className={`ptask-due-chip ${isAllDone ? 'is-done' : isLate ? 'is-late' : ''}`}
                    >
                      <CalendarDays size={13} aria-hidden="true" />
                      {task.dueDate !== null
                        ? `${l('กำหนดส่ง', 'Due')} ${formatThaiDue(task.dueDate)}`
                        : l('ไม่มีกำหนดส่ง', 'No due date')}
                    </span>
                    <ChevronDown
                      className={`ptask-chevron ${isOpen ? 'is-open' : ''}`}
                      size={18}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                <div className={`ptask-drawer ${isOpen ? 'is-open' : ''}`}>
                  <div className="ptask-drawer-inner">
                    {task.description && (
                      <p className="ptask-desc">{task.description}</p>
                    )}
                    {task.processes.length > 0 ? (
                      <>
                        <div className="proj-progress-row ptask-bar-row">
                          <div className="project-progress is-polished">
                            <span style={{ width: `${pct}%` }} />
                          </div>
                          <span
                            className={`proj-progress-pill ${pct === 100 ? 'is-complete' : ''}`}
                          >
                            {doneSteps}/{task.processes.length} · {pct}%
                          </span>
                        </div>
                        <div className="ptask-steps-grid">
                          {task.processes.map((proc, sIdx) => {
                            const done = proc.status === 'COMPLETED'
                            const pLate =
                              !done &&
                              proc.dueDate !== null &&
                              proc.dueDate < now
                            const key = `${task.id}:${proc.id}`
                            return (
                              <div
                                key={proc.id}
                                className={`room-process-card is-polished ${done ? 'is-done' : pLate ? 'is-overdue' : `is-step-${sIdx % 5}`}`}
                              >
                                <div className="process-card-heading">
                                  <div className="process-title-block">
                                    <span className="process-step-pill">
                                      {l('ขั้นตอน', 'Process')} {sIdx + 1}
                                    </span>
                                    <h3>{proc.name}</h3>
                                  </div>
                                  <label
                                    className={`process-check-pill ${done ? 'is-checked' : ''}`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={done}
                                      disabled={busyKey === key}
                                      onChange={async (e) => {
                                        setBusyKey(key)
                                        try {
                                          await onToggleProcess(
                                            task,
                                            proc.id,
                                            e.target.checked,
                                          )
                                        } finally {
                                          setBusyKey(null)
                                        }
                                      }}
                                    />
                                    <span
                                      className="process-check-visual"
                                      aria-hidden="true"
                                    >
                                      <svg viewBox="0 0 16 16" fill="none">
                                        <path
                                          d="M3.5 8.4L6.6 11.4L12.6 4.8"
                                          stroke="currentColor"
                                          strokeWidth="2.2"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    </span>
                                    <span className="process-check-label">
                                      {l('เสร็จแล้ว', 'Completed')}
                                    </span>
                                  </label>
                                </div>
                                <div
                                  className={`process-due ${done ? 'is-done' : pLate ? 'changed' : ''}`}
                                >
                                  <span
                                    className="process-due-icon"
                                    aria-hidden="true"
                                  >
                                    <CalendarDays size={14} />
                                  </span>
                                  <div className="process-due-copy">
                                    {proc.dueDate !== null ? (
                                      <div>
                                        <small>{l('กำหนดส่ง', 'Due')}</small>{' '}
                                        <strong>
                                          {formatThaiDue(proc.dueDate)}
                                        </strong>
                                      </div>
                                    ) : (
                                      <div className="process-due-none">
                                        {l('ไม่มีกำหนดส่ง', 'No due date')}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </>
                    ) : (
                      <p className="ptask-no-steps">
                        {l('ยังไม่มีขั้นตอนย่อยในงานนี้', 'No sub-steps yet')}
                      </p>
                    )}

                    <div className="ptask-drawer-foot">
                      <Link
                        className="ptask-detail-link"
                        to={`/tasks/${task.id}`}
                      >
                        <span>
                          {l('ดูรายละเอียดทั้งหมด', 'Open full details')}
                        </span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
