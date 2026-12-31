import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
} from 'react'
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Clock3,
  Crown,
  Eye,
  GripVertical,
  Layers3,
  Pencil,
  Plus,
  Sparkles,
  Star,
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
import { useFlipList } from '../useFlipList'
import type { ProjectTemplate } from '../projectTemplates'

type DraftStep = {
  id: string
  name: string
  description: string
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
  // Store at 12:00 UTC so viewing across UTC-11..UTC+12 timezones never shifts the calendar date by ±1 day
  return Date.UTC(y, m - 1, d, 12, 0, 0)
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
  return { id: trackingId(), name: '', description: '', dueDate: '' }
}

function InlineCalendarPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (next: string) => void
}) {
  const { l } = useTrackingText()
  const isThai = l('th', 'en') === 'th'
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
  const weekdays = isThai
    ? ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา']
    : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
  const formatKey = (day: number) =>
    `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  return (
    <div className="proj-inline-cal">
      <div className="proj-inline-cal-head">
        <span className="proj-inline-cal-title">
          <CalendarDays size={15} aria-hidden="true" />
          {month.toLocaleDateString(isThai ? 'th-TH' : 'en-GB', {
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

function msToIsoDate(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return ''
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function PersonalTaskCreator({
  actor,
  initialTask,
  initialTemplate,
  maxSteps = 5,
  onRequestGold,
  onClose,
  onSave,
}: {
  actor: Actor
  initialTask?: TrackingTask
  initialTemplate?: ProjectTemplate | null
  maxSteps?: number
  onRequestGold?: () => void
  onClose: () => void
  onSave: (task: TrackingTask) => Promise<void>
}) {
  const { l } = useTrackingText()
  const [name, setName] = useState(
    initialTask?.name ?? initialTemplate?.name ?? '',
  )
  const [description, setDescription] = useState(
    initialTask?.description ?? initialTemplate?.description ?? '',
  )
  const [dueDate, setDueDate] = useState(() =>
    msToIsoDate(initialTask?.dueDate ?? null),
  )
  const [steps, setSteps] = useState<DraftStep[]>(() => {
    if (initialTask?.processes.length) {
      return initialTask.processes.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description ?? '',
        dueDate: msToIsoDate(p.dueDate),
      }))
    }
    if (initialTemplate?.steps.length) {
      return initialTemplate.steps.slice(0, maxSteps).map((s) => ({
        id: trackingId(),
        name: s.name,
        description: s.description ?? '',
        dueDate: '',
      }))
    }
    return [newDraftStep()]
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [goldUpsellOpen, setGoldUpsellOpen] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map())
  const prevPositions = useRef<Map<string, number> | null>(null)
  const savedScrollLeft = useRef<number | null>(null)

  useEffect(() => {
    const el = board.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return
      const target = event.target as HTMLElement | null
      if (target && target.tagName === 'TEXTAREA') return
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault()
        el.scrollLeft += event.deltaY
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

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
      title={
        initialTask
          ? l('แก้ไขงาน', 'Edit task')
          : l('สร้างงาน', 'Create task')
      }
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
                const prev = initialTask?.processes.find((p) => p.id === s.id)
                if (prev) {
                  return {
                    ...prev,
                    name: s.name.trim(),
                    description: s.description.trim(),
                    dueDate: pDue,
                    originalDue: prev.originalDue ?? pDue,
                  }
                }
                return {
                  id: s.id,
                  name: s.name.trim(),
                  description: s.description.trim(),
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
          } catch (err) {
            if (err instanceof Error && err.message === 'PERSONAL_TASK_LIMIT') {
              setError(
                l(
                  'สร้างงานส่วนตัวครบขีดจำกัดแล้ว กรุณาสมัคร Gold Member เพื่อปลดล็อก 30 งาน',
                  'Personal task limit reached. Upgrade to Gold Member for 30 tasks.',
                ),
              )
            } else {
              setError(
                l('บันทึกงานไม่สำเร็จ กรุณาลองใหม่', 'Could not save task'),
              )
            }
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
                placeholder={l('ระบุชื่องานของคุณ...', 'Enter your task title...')}
              />
            </label>
            <label>
              {l('รายละเอียด', 'Description')}
              <textarea
                rows={4}
                maxLength={2000}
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
                        'ระบุชื่อขั้นตอนงาน...',
                        'Enter step name...',
                      )}
                    />
                  </label>

                  <label>
                    {l('รายละเอียดขั้นตอน', 'Step description')}
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={step.description}
                      onChange={(e) =>
                        updateStep(step.id, { description: e.target.value })
                      }
                      placeholder={l(
                        'ระบุรายละเอียดขั้นตอนงาน... (ไม่บังคับ)',
                        'Add step details... (optional)',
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
              className={`step-ghost-add-card personal-step-ghost ${steps.length >= maxSteps && maxSteps <= 5 ? 'is-premium-lock' : ''}`}
              onClick={() => {
                if (steps.length >= maxSteps) {
                  if (maxSteps <= 5) {
                    setGoldUpsellOpen(true)
                    return
                  }
                  setError(
                    l(
                      `เพิ่มขั้นตอนได้สูงสุด ${maxSteps} ขั้นตอนต่องาน`,
                      `Maximum ${maxSteps} steps per task`,
                    ),
                  )
                  return
                }
                setError('')
                setSteps((items) => [...items, newDraftStep()])
                requestAnimationFrame(() => {
                  if (board.current)
                    board.current.scrollLeft = board.current.scrollWidth
                })
              }}
            >
              <span className="step-ghost-add-inner">
                {steps.length >= maxSteps && maxSteps <= 5 ? (
                  <>
                    <span className="step-ghost-plus is-gold" aria-hidden="true">
                      <Crown size={22} />
                    </span>
                    <strong className="step-ghost-gold-title">
                      {l('เพิ่มขั้นตอนที่ 6+', 'Add Step 6+')}
                    </strong>
                    <span className="step-ghost-premium-hint">
                      Gold Member
                    </span>
                  </>
                ) : (
                  <>
                    <span className="step-ghost-plus" aria-hidden="true">
                      <Plus size={22} />
                    </span>
                    <strong>{l('เพิ่มขั้นตอน', 'Add process')}</strong>
                  </>
                )}
              </span>
            </button>
          </div>
        </section>
      </form>
      {goldUpsellOpen && (
        <Modal
          title={l('ปลดล็อก Gold Member', 'Unlock Gold Member')}
          onClose={() => setGoldUpsellOpen(false)}
        >
          <div style={{ display: 'grid', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '14px 16px',
                borderRadius: 16,
                background:
                  'linear-gradient(135deg, #fffbeb 0%, #fef3c7 55%, #fde68a 100%)',
                border: '1px solid #f59e0b',
              }}
            >
              <span
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: '#ffffff',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                  boxShadow: '0 6px 14px rgba(217, 119, 6, 0.3)',
                }}
              >
                <Crown size={22} aria-hidden="true" />
              </span>
              <div style={{ display: 'grid', gap: 2 }}>
                <strong style={{ fontSize: 16, color: '#78350f' }}>
                  {l(
                    'งานใหญ่ไม่ควรถูกจำกัดแค่ 5 ขั้นตอน!',
                    'Big goals deserve more than 5 steps!',
                  )}
                </strong>
                <small style={{ color: '#92400e', fontWeight: 600 }}>
                  {l(
                    'อัปเกรดเป็น Gold Member เพื่อวางแผนงานส่วนตัวและจัดการโปรเจกต์ได้เต็มพิกัด',
                    'Upgrade to Gold Member to plan detailed personal tasks without limits.',
                  )}
                </small>
              </div>
            </div>

            <ul
              style={{
                margin: 0,
                paddingLeft: 20,
                display: 'grid',
                gap: 8,
                color: '#1e293b',
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              <li>
                {l(
                  'สร้างขั้นตอนงานส่วนตัวได้สูงสุดถึง 30 ขั้นตอนต่องาน (จากเดิม 5)',
                  'Up to 30 steps per personal task (was 5)',
                )}
              </li>
              <li>
                {l(
                  'สร้างงานส่วนตัวได้มากถึง 30 งาน (จากเดิม 3 งาน)',
                  'Up to 30 personal tasks (was 3)',
                )}
              </li>
              <li>
                {l(
                  'พร้อมสิทธิ์สร้าง Premium Office สูงสุด 3 ห้อง (30 โปรเจกต์ / 35 คน)',
                  'Plus up to 3 Premium Offices (30 projects / 35 members)',
                )}
              </li>
            </ul>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setGoldUpsellOpen(false)}
              >
                {l('ไว้ทีหลัง', 'Maybe later')}
              </button>
              {onRequestGold && (
                <button
                  type="button"
                  className="primary-action"
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                    borderColor: '#d97706',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  onClick={() => {
                    setGoldUpsellOpen(false)
                    onRequestGold()
                  }}
                >
                  <Sparkles size={16} aria-hidden="true" />
                  {l('ปลดล็อก Gold Member เลย', 'Unlock Gold Member')}
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </Modal>
  )
}

export function PersonalTaskList({
  tasks,
  now,
  initialExpandedId = null,
  starredIds = [],
  onToggleStar,
  onSaveAsTemplate,
  onArchiveTask,
  onEditTask,
  onDeleteTask,
  onChangeProcessStatus,
  onPostponeProcess,
}: {
  tasks: TrackingTask[]
  now: number
  initialExpandedId?: string | null
  starredIds?: string[]
  onToggleStar?: (taskId: string) => void
  onSaveAsTemplate?: (task: TrackingTask) => void
  onArchiveTask?: (task: TrackingTask) => Promise<void>
  onEditTask: (task: TrackingTask) => void
  onDeleteTask: (task: TrackingTask) => Promise<void>
  onChangeProcessStatus: (
    task: TrackingTask,
    processId: string,
    status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED',
  ) => Promise<void>
  onPostponeProcess: (
    task: TrackingTask,
    processId: string,
    dueDateMs: number | null,
    reason: string,
  ) => Promise<void>
}) {
  const { l } = useTrackingText()
  const [expandedId, setExpandedId] = useState<string | null>(initialExpandedId)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [confirmDeleteTask, setConfirmDeleteTask] = useState<TrackingTask | null>(
    null,
  )
  const [pendingStatuses, setPendingStatuses] = useState<
    Record<string, 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'>
  >({})
  const [dueDialog, setDueDialog] = useState<{
    task: TrackingTask
    proc: TrackingProcess
  } | null>(null)
  const [detailDialog, setDetailDialog] = useState<{
    index: number
    proc: TrackingProcess
  } | null>(null)
  const [dueInput, setDueInput] = useState('')
  const [dueReason, setDueReason] = useState('')

  const todayIso = localDate(new Date(now))
  const isOverdueStamp = (stamp: number | null) =>
    stamp !== null && msToIsoDate(stamp) < todayIso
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
      (isOverdueStamp(t.dueDate) ||
        t.processes.some(
          (p) => p.status !== 'COMPLETED' && isOverdueStamp(p.dueDate),
        )),
  ).length
  const activeCount = Math.max(0, totalCount - completedCount)
  const sortedTasks = [...tasks].sort((a, b) => {
    const sa = starredIds.includes(a.id) ? 1 : 0
    const sb = starredIds.includes(b.id) ? 1 : 0
    return sb - sa
  })
  const tasksFlipRef = useFlipList<HTMLDivElement>(
    sortedTasks.map((t) => t.id).join(','),
    1000,
  )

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
        <div className="ptask-list" ref={tasksFlipRef}>
          {sortedTasks.map((task, idx) => {
            const isOpen = expandedId === task.id
            const isStarred = starredIds.includes(task.id)
            const doneSteps = task.processes.filter(
              (p) => p.status === 'COMPLETED',
            ).length
            const pct = taskProgress(task)
            const isAllDone =
              task.state === 'CLOSED' ||
              (task.processes.length > 0 &&
                doneSteps === task.processes.length)
            const isLate = !isAllDone && isOverdueStamp(task.dueDate)

            return (
              <article
                key={task.id}
                data-flip-id={task.id}
                className={`ptask-item ${isOpen ? 'is-open' : ''} ${isAllDone ? 'is-done' : isLate ? 'is-late' : ''} ${isStarred ? 'is-starred' : ''}`}
              >
                <div className="ptask-row-head">
                  {onToggleStar && (
                    <button
                      type="button"
                      className={`star-toggle-btn is-ptask ${isStarred ? 'is-starred' : ''}`}
                      aria-label={
                        isStarred
                          ? l('ยกเลิกติดดาวงาน', 'Unstar task')
                          : l('ติดดาวงาน', 'Star task')
                      }
                      title={
                        isStarred
                          ? l('ยกเลิกติดดาว', 'Remove star')
                          : l('ติดดาวไว้ด้านบน', 'Pin to top')
                      }
                      aria-pressed={isStarred}
                      onClick={() => onToggleStar(task.id)}
                    >
                      <Star
                        size={15}
                        fill={isStarred ? '#f59e0b' : 'none'}
                        stroke={isStarred ? '#f59e0b' : 'currentColor'}
                        aria-hidden="true"
                      />
                    </button>
                  )}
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
                </div>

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
                            const savedStatus:
                              | 'NOT_STARTED'
                              | 'IN_PROGRESS'
                              | 'COMPLETED' =
                              proc.status === 'COMPLETED'
                                ? 'COMPLETED'
                                : proc.status === 'IN_PROGRESS'
                                  ? 'IN_PROGRESS'
                                  : 'NOT_STARTED'
                            const key = `${task.id}:${proc.id}`
                            const draftStatus =
                              pendingStatuses[key] ?? savedStatus
                            const statusClass =
                              savedStatus === 'COMPLETED'
                                ? 'st-completed'
                                : savedStatus === 'IN_PROGRESS'
                                  ? 'st-in_progress'
                                  : 'st-acknowledged'
                            const draftClass =
                              draftStatus === 'COMPLETED'
                                ? 'st-completed'
                                : draftStatus === 'IN_PROGRESS'
                                  ? 'st-in_progress'
                                  : 'st-acknowledged'
                            const done = savedStatus === 'COMPLETED'
                            const pLate = !done && isOverdueStamp(proc.dueDate)
                            return (
                              <div
                                key={proc.id}
                                className={`room-process-card is-polished ${done ? 'is-done' : pLate ? 'is-overdue' : savedStatus === 'IN_PROGRESS' ? 'is-status-progress' : `is-step-${sIdx % 5}`}`}
                              >
                                <div className="process-card-heading">
                                  <div className="process-title-block">
                                    <span className="process-step-pill">
                                      {l('ขั้นตอน', 'Process')} {sIdx + 1}
                                    </span>
                                    <h3>{proc.name}</h3>
                                  </div>
                                  <span
                                    className={`process-status-current ${statusClass}`}
                                  >
                                    {savedStatus === 'COMPLETED' ? (
                                      <>
                                        <CheckCircle2 size={13} aria-hidden="true" />
                                        {l('งานสำเร็จ', 'Completed')}
                                      </>
                                    ) : savedStatus === 'IN_PROGRESS' ? (
                                      <>
                                        <Clock3 size={13} aria-hidden="true" />
                                        {l('กำลังดำเนินการ', 'In progress')}
                                      </>
                                    ) : (
                                      <>
                                        <Eye size={13} aria-hidden="true" />
                                        {l('รับทราบงาน', 'Acknowledged')}
                                      </>
                                    )}
                                  </span>
                                </div>

                                {proc.description?.trim() && (
                                  <button
                                    type="button"
                                    className="process-desc-preview"
                                    onClick={() =>
                                      setDetailDialog({
                                        index: sIdx,
                                        proc,
                                      })
                                    }
                                    title={l(
                                      'คลิกเพื่อดูรายละเอียดเต็ม',
                                      'Click to view full details',
                                    )}
                                  >
                                    <span className="process-desc-clamp">
                                      {proc.description}
                                    </span>
                                  </button>
                                )}

                                <div className="process-status-box">
                                  <div className="process-status-controls">
                                    <select
                                      className={`process-status-select ${draftClass}`}
                                      aria-label={l('สถานะงาน', 'Task status')}
                                      value={draftStatus}
                                      disabled={busyKey === key}
                                      onChange={(e) =>
                                        setPendingStatuses((prev) => ({
                                          ...prev,
                                          [key]: e.target.value as
                                            | 'NOT_STARTED'
                                            | 'IN_PROGRESS'
                                            | 'COMPLETED',
                                        }))
                                      }
                                    >
                                      <option value="NOT_STARTED">
                                        {l('รับทราบงาน', 'Acknowledged')}
                                      </option>
                                      <option value="IN_PROGRESS">
                                        {l('กำลังดำเนินการ', 'In progress')}
                                      </option>
                                      <option value="COMPLETED">
                                        {l('งานสำเร็จ', 'Completed')}
                                      </option>
                                    </select>
                                    <button
                                      type="button"
                                      className={`process-status-submit ${draftClass}`}
                                      disabled={busyKey === key}
                                      onClick={async () => {
                                        setBusyKey(key)
                                        try {
                                          await onChangeProcessStatus(
                                            task,
                                            proc.id,
                                            draftStatus,
                                          )
                                          setPendingStatuses((prev) => {
                                            const next = { ...prev }
                                            delete next[key]
                                            return next
                                          })
                                        } finally {
                                          setBusyKey(null)
                                        }
                                      }}
                                    >
                                      Submit
                                    </button>
                                  </div>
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

                                <div className="process-card-actions">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDueInput(msToIsoDate(proc.dueDate))
                                      setDueReason('')
                                      setDueDialog({ task, proc })
                                    }}
                                  >
                                    <CalendarClock size={13} aria-hidden="true" />
                                    <span>
                                      {proc.dueDate !== null
                                        ? l('เลื่อนกำหนดส่ง', 'Postpone')
                                        : l('ตั้งกำหนดส่ง', 'Set due date')}
                                    </span>
                                  </button>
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

                    <div
                      className="ptask-drawer-foot"
                      style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}
                    >
                      {isAllDone && onArchiveTask && (
                        <button
                          type="button"
                          className="primary-action"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 12px',
                            fontSize: 13,
                            background: 'linear-gradient(135deg, #16a34a, #15803d)',
                            borderColor: '#15803d',
                          }}
                          disabled={busyKey === `archive:${task.id}`}
                          onClick={async () => {
                            setBusyKey(`archive:${task.id}`)
                            try {
                              await onArchiveTask(task)
                            } finally {
                              setBusyKey(null)
                            }
                          }}
                        >
                          <Archive size={14} aria-hidden="true" />
                          {l('เก็บเข้าประวัติ (+5 Gold)', 'Archive to History (+5 Gold)')}
                        </button>
                      )}
                      {onSaveAsTemplate && (
                        <button
                          type="button"
                          className="secondary-button"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 12px',
                            fontSize: 13,
                          }}
                          onClick={() => onSaveAsTemplate(task)}
                        >
                          <BookmarkPlus size={14} aria-hidden="true" />
                          {l('บันทึกเป็นเทมเพลต', 'Save as template')}
                        </button>
                      )}
                      <button
                        type="button"
                        className="secondary-button"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 12px',
                          fontSize: 13,
                        }}
                        onClick={() => onEditTask(task)}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        {l('แก้ไขงาน', 'Edit task')}
                      </button>
                      <button
                        type="button"
                        className="secondary-button"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 12px',
                          fontSize: 13,
                          color: '#dc2626',
                          borderColor: '#fecaca',
                          background: '#fef2f2',
                        }}
                        onClick={() => setConfirmDeleteTask(task)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        {l('ลบงาน', 'Delete')}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
      {confirmDeleteTask && (
        <Modal
          title={l('ยืนยันการลบงาน', 'Confirm Task Deletion')}
          onClose={() => setConfirmDeleteTask(null)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: '#334155', lineHeight: 1.6 }}>
              {l(
                `ยืนยันลบงาน "${confirmDeleteTask.name}" หรือไม่?`,
                `Delete task "${confirmDeleteTask.name}"?`,
              )}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setConfirmDeleteTask(null)}
              >
                {l('ยกเลิก', 'Cancel')}
              </button>
              <button
                type="button"
                className="room-delete-button"
                onClick={() => {
                  const target = confirmDeleteTask
                  setConfirmDeleteTask(null)
                  void onDeleteTask(target)
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
                {l('ยืนยันลบงาน', 'Delete')}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {detailDialog && (
        <Modal
          title={`${l('ขั้นตอน', 'Process')} ${detailDialog.index + 1}: ${detailDialog.proc.name}`}
          onClose={() => setDetailDialog(null)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            {detailDialog.proc.dueDate !== null && (
              <small style={{ color: '#475569', fontWeight: 700 }}>
                {l('กำหนดส่ง', 'Due')}: {formatThaiDue(detailDialog.proc.dueDate)}
              </small>
            )}
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 14,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                color: '#1e293b',
                fontSize: 14.5,
                lineHeight: 1.65,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {detailDialog.proc.description}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="primary-action"
                onClick={() => setDetailDialog(null)}
              >
                {l('ปิด', 'Close')}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {dueDialog && (
        <Modal
          title={l('เปลี่ยนกำหนดส่งขั้นตอน', 'Change step deadline')}
          onClose={() => setDueDialog(null)}
        >
          <form
            style={{ display: 'grid', gap: 12 }}
            onSubmit={async (e) => {
              e.preventDefault()
              const ms = dueInput ? toStamp(dueInput) : null
              await onPostponeProcess(
                dueDialog.task,
                dueDialog.proc.id,
                ms,
                dueReason.trim(),
              )
              setDueDialog(null)
            }}
          >
            <label style={{ display: 'grid', gap: 6 }}>
              <span>{l('กำหนดส่งใหม่', 'New due date')}</span>
              <input
                type="date"
                value={dueInput}
                onChange={(e) => setDueInput(e.target.value)}
              />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span>{l('เหตุผล (ไม่บังคับ)', 'Reason (optional)')}</span>
              <input
                type="text"
                maxLength={120}
                value={dueReason}
                onChange={(e) => setDueReason(e.target.value)}
                placeholder={l('ระบุเหตุผล...', 'Optional reason...')}
              />
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setDueDialog(null)}
              >
                {l('ยกเลิก', 'Cancel')}
              </button>
              <button type="submit" className="primary-action">
                {l('บันทึก', 'Save')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
