import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
} from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  FolderKanban,
  GripVertical,
  Layers3,
  Mail,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  UserRound,
} from 'lucide-react'
import Modal from './Modal'
import RoomProcessCard from './RoomProcessCard'
import ProjectCelebration from './ProjectCelebration'
import { localDate } from './roomProcessDates'
import { sceneId, type RoomProject, type RoomScene } from './roomScene'
import { useTrackingText } from './tracking/ui'
import { useEmailNicknames } from './useEmailNicknames'
import { useAuth } from './authContext'
import { useLocalWorkspace } from './localWorkspace'
import { useFlipList } from './useFlipList'

type Person = { id: string; name: string; email?: string }
type Process = RoomProject['processes'][number]

function newProcess(): Process {
  return {
    id: sceneId(),
    name: '',
    description: '',
    assigneeId: '',
    assigneeName: '',
    assigneeEmail: '',
    completed: false,
    dueDate: '',
    originalDue: '',
    deadlineChanges: [],
    updates: [],
  }
}

export default function RoomProjects({
  projects,
  people,
  historyOpen,
  canManage = true,
  isOwner = true,
  maxProjects = 3,
  maxProcesses = 7,
  isExpiredPremium = false,
  onRequestUpgrade,
  onDeleteProject,
  onPatchProcess,
  currentUserEmail = '',
  currentUserUid = '',
  onChange,
}: {
  projects: RoomProject[]
  people: Person[]
  historyOpen: boolean
  canManage?: boolean
  isOwner?: boolean
  maxProjects?: number
  maxProcesses?: number
  isExpiredPremium?: boolean
  onRequestUpgrade?: () => void
  onDeleteProject?: (projectId: string) => void
  onPatchProcess?: (projectId: string, next: Process) => void
  currentUserEmail?: string
  currentUserUid?: string
  onChange: (
    projects: RoomScene['projects'],
    changedProject?: RoomProject,
  ) => void
}) {
  const { l } = useTrackingText()
  const { data: workspaceData, toggleStarProject } = useLocalWorkspace()
  const starredProjectIds = workspaceData.starredProjectIds
  const [editing, setEditing] = useState<RoomProject | 'new' | null>(null)
  const [limitNotice, setLimitNotice] = useState('')
  const [celebrating, setCelebrating] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [confirmProjectAction, setConfirmProjectAction] = useState<{
    mode: 'soft' | 'permanent'
    project: RoomProject
  } | null>(null)
  const myEmail = currentUserEmail.trim().toLowerCase()
  const canToggleStep = (process: Process) => {
    if (canManage) return true
    if (myEmail && process.assigneeEmail.trim().toLowerCase() === myEmail) {
      return true
    }
    if (currentUserUid && process.assigneeId === currentUserUid) return true
    if (isOwner && process.assigneeId === 'owner') return true
    return false
  }
  const resolveNickname = useEmailNicknames(
    projects.flatMap((project) =>
      project.processes.map((process) => process.assigneeEmail),
    ),
  )
  const TRASH_MS = 7 * 86_400_000
  const [nowMs, setNowMs] = useState(Date.now)
  const active = projects
    .filter((project) => !project.archivedAt && !project.deletedAt)
    .sort((a, b) => {
      const sa = starredProjectIds.includes(a.id) ? 1 : 0
      const sb = starredProjectIds.includes(b.id) ? 1 : 0
      return sb - sa
    })
  const projectsFlipRef = useFlipList<HTMLElement>(
    active.map((p) => p.id).join(','),
    1000,
  )
  const history = projects.filter(
    (project) => project.archivedAt && !project.deletedAt,
  )
  const trashed = projects.filter((project) => {
    if (!project.deletedAt) return false
    const ts = Date.parse(project.deletedAt)
    return Number.isFinite(ts) && nowMs - ts < TRASH_MS
  })
  const celebration = active.find((project) => project.id === celebrating)
  const [, setToday] = useState(localDate)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setToday(localDate())
      setNowMs(Date.now())
    }, 60000)
    return () => window.clearInterval(timer)
  }, [])
  const trashDaysLeft = (deletedAt: string) => {
    const ts = Date.parse(deletedAt)
    if (!Number.isFinite(ts)) return 0
    return Math.max(1, Math.ceil((ts + TRASH_MS - nowMs) / 86_400_000))
  }
  return (
    <section className="room-projects" ref={projectsFlipRef}>
      <div className="section-heading">
        <div>
          <h2>
            {l('โปรเจกต์และขั้นตอนงาน', 'Projects and processes')} (
            {active.length}/{maxProjects})
          </h2>
          <p>
            {l(
              'ติดตามงานและผู้รับผิดชอบแต่ละขั้นตอน',
              'Track work and the person responsible for each step',
            )}
          </p>
        </div>
        {canManage && (
          <button
            className="primary-action"
            onClick={() => {
              if (active.length >= maxProjects) {
                setLimitNotice(
                  isExpiredPremium
                    ? l(
                      'ตอนนี้ Gold Member หมดอายุ จึงไม่สามารถสร้างโปรเจกต์เกิน 3 โปรเจกต์ได้ กรุณาต่ออายุ Gold Member',
                      'Gold Member has expired. You cannot create more than 3 projects until renewed.',
                    )
                    : l(
                      `สร้างโปรเจกต์ครบโควต้าห้องแล้ว (${active.length}/${maxProjects} โปรเจกต์)`,
                      `Project limit reached (${active.length}/${maxProjects} projects)`,
                    ),
                )
                return
              }
              setLimitNotice('')
              setEditing('new')
            }}
          >
            <Plus size={17} /> {l('สร้างโปรเจกต์', 'Create project')}
          </button>
        )}
      </div>
      {limitNotice && (
        <p className="form-error" role="alert" style={{ marginTop: 8 }}>
          {limitNotice}
        </p>
      )}
      <section
        id="room-project-history"
        className="project-history"
        hidden={!historyOpen}
      >
        <h2>
          {l('ประวัติโปรเจกต์ที่เสร็จแล้ว', 'Completed Projects')} (
          {history.length})
        </h2>
        {history.length === 0 && (
          <p>{l('ยังไม่มีโปรเจกต์ที่ปิดแล้ว', 'No closed projects yet')}</p>
        )}
        {history.map((project) => (
          <article className="room-project-card" key={project.id}>
            <h3>{project.name}</h3>
            <ul>
              {project.processes.map((process) => (
                <li key={process.id}>
                  <strong>{process.name}</strong> ·{' '}
                  {resolveNickname(
                    process.assigneeEmail,
                    process.assigneeName,
                    process.assigneeId,
                  )}
                  {process.assigneeEmail ? ` (${process.assigneeEmail})` : ''}
                </li>
              ))}
            </ul>
          </article>
        ))}

        <div className="project-trash-section">
          <h2>
            <Trash2 size={16} aria-hidden="true" />{' '}
            {l('โปรเจกต์ที่ลบ (เก็บไว้ 7 วัน)', 'Deleted Projects (7-day Trash)')}{' '}
            ({trashed.length})
          </h2>
          {trashed.length === 0 ? (
            <p>{l('ไม่มีโปรเจกต์ในถังขยะ', 'Trash is empty')}</p>
          ) : (
            trashed.map((project) => (
              <article
                className="room-project-card project-trash-card"
                key={project.id}
              >
                <div className="project-trash-row">
                  <div>
                    <h3>{project.name}</h3>
                    <small>
                      {l(
                        `จะลบถาวรอัตโนมัติในอีก ${trashDaysLeft(project.deletedAt)} วัน`,
                        `Permanently deleted in ${trashDaysLeft(project.deletedAt)} day(s)`,
                      )}
                    </small>
                  </div>
                  {canManage && (
                    <div className="project-trash-actions">
                      <button
                        type="button"
                        className="btn-restore-proj"
                        onClick={() => {
                          if (active.length >= maxProjects) {
                            setLimitNotice(
                              isExpiredPremium
                                ? l(
                                    'ตอนนี้ Gold Member หมดอายุ จึงไม่สามารถมีโปรเจกต์ที่กำลังทำเกิน 3 โปรเจกต์ได้',
                                    'Gold Member expired. Active projects are capped at 3.',
                                  )
                                : l(
                                    `ครบจำนวนโปรเจกต์สูงสุด (${maxProjects} โปรเจกต์) แล้ว`,
                                    `Maximum active projects reached (${maxProjects}).`,
                                  ),
                            )
                            return
                          }
                          const restored: RoomProject = {
                            ...project,
                            deletedAt: '',
                          }
                          onChange(
                            projects.map((p) =>
                              p.id === project.id ? restored : p,
                            ),
                            restored,
                          )
                        }}
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        {l('กู้คืน', 'Restore')}
                      </button>
                      {isOwner && (
                        <button
                          type="button"
                          className="btn-perm-del-proj"
                          onClick={() =>
                            setConfirmProjectAction({
                              mode: 'permanent',
                              project,
                            })
                          }
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          {l('ลบถาวร', 'Delete now')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>
      {active.length === 0 && (
        <p className="local-notice">
          {l(
            'ยังไม่มีโปรเจกต์ สร้างโปรเจกต์แรกเพื่อเพิ่มขั้นตอนงาน',
            'No projects yet. Create a project to add processes.',
          )}
        </p>
      )}
      {active.map((project, projIndex) => {
        const completed = project.processes.filter((p) => p.completed).length
        const percent = project.processes.length
          ? Math.floor((completed / project.processes.length) * 100)
          : 0
        const isOpen = expandedId === project.id
        const isStarredProject = starredProjectIds.includes(project.id)
        const isAllDone =
          project.processes.length > 0 &&
          completed === project.processes.length
        return (
          <article
            className={`room-project-card is-polished proj-accordion ${isOpen ? 'is-open' : ''} ${isAllDone ? 'is-all-done' : ''} ${isStarredProject ? 'is-starred' : ''}`}
            key={project.id}
            data-flip-id={project.id}
          >
            <div className="proj-accordion-bar">
              <button
                type="button"
                className={`star-toggle-btn is-project ${isStarredProject ? 'is-starred' : ''}`}
                aria-label={
                  isStarredProject
                    ? l('ยกเลิกติดดาวโปรเจกต์', 'Unstar project')
                    : l('ติดดาวโปรเจกต์', 'Star project')
                }
                title={
                  isStarredProject
                    ? l('ยกเลิกติดดาว', 'Remove star')
                    : l('ติดดาวไว้ด้านบน', 'Pin to top')
                }
                aria-pressed={isStarredProject}
                onClick={() => toggleStarProject(project.id)}
              >
                <Star
                  size={15}
                  fill={isStarredProject ? '#f59e0b' : 'none'}
                  stroke={isStarredProject ? '#f59e0b' : 'currentColor'}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                className="proj-accordion-trigger"
                aria-expanded={isOpen}
                onClick={() => setExpandedId(isOpen ? null : project.id)}
              >
                <span className="proj-accordion-left">
                  <span className="proj-accordion-num">{projIndex + 1}.</span>
                  <span className="proj-card-icon is-compact" aria-hidden="true">
                    <FolderKanban size={17} />
                  </span>
                  <strong className="proj-accordion-title">
                    {project.name}
                  </strong>
                  <span
                    className={`proj-progress-pill ${isAllDone ? 'is-complete' : ''}`}
                  >
                    {percent}%
                  </span>
                </span>
                <span className="proj-accordion-right">
                  {!isAllDone && project.dueDate && (
                    <span className="proj-card-due-pill">
                      <CalendarDays size={13} aria-hidden="true" />
                      {l('กำหนดส่ง', 'Due')}: <b>{project.dueDate}</b>
                    </span>
                  )}
                  <ChevronDown
                    size={18}
                    className={`proj-accordion-chevron ${isOpen ? 'is-open' : ''}`}
                    aria-hidden="true"
                  />
                </span>
              </button>

              <div className="proj-card-head-right">
                {isAllDone && canManage && (
                  <button
                    type="button"
                    className="project-complete-button is-header"
                    onClick={() => setCelebrating(project.id)}
                  >
                    <Sparkles size={14} aria-hidden="true" />
                    {l('โปรเจกต์สำเร็จ', 'Project complete')}
                  </button>
                )}
                {canManage && (
                  <>
                    <button
                      type="button"
                      className="icon-button proj-card-edit-btn"
                      aria-label={
                        l('แก้ไขโปรเจกต์', 'Edit project') + ' ' + project.name
                      }
                      onClick={() => setEditing(project)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-button proj-card-del-btn"
                      aria-label={
                        l('ลบโปรเจกต์', 'Delete project') + ' ' + project.name
                      }
                      title={l(
                        'ย้ายไปยังประวัติ (เก็บไว้ 7 วัน)',
                        'Move to History trash (kept for 7 days)',
                      )}
                      onClick={() =>
                        setConfirmProjectAction({ mode: 'soft', project })
                      }
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className={`proj-accordion-drawer ${isOpen ? 'is-open' : ''}`}>
              <div className="proj-accordion-inner">
                {project.description && (
                  <p className="proj-card-desc proj-accordion-desc">
                    {project.description}
                  </p>
                )}
                <div className="proj-progress-row">
                  <div className="project-progress is-polished">
                    <span style={{ width: percent + '%' }} />
                  </div>
                  <span
                    className={`proj-progress-pill ${isAllDone ? 'is-complete' : ''}`}
                  >
                    {completed}/{project.processes.length} · {percent}%
                  </span>
                </div>
                <div
                  className="process-board"
                  aria-label={l(
                    'ขั้นตอนงาน เลื่อนด้านข้าง',
                    'Processes, scroll horizontally',
                  )}
                  tabIndex={0}
                >
                  {project.processes.map((process, index) => (
                    <RoomProcessCard
                      key={process.id}
                      process={process}
                      index={index}
                      canToggleCompleted={canToggleStep(process)}
                      assigneeDisplayName={resolveNickname(
                        process.assigneeEmail,
                        process.assigneeName,
                        process.assigneeId,
                      )}
                      onChange={(next) => {
                        if (onPatchProcess) {
                          onPatchProcess(project.id, next)
                          return
                        }
                        const updatedProject: RoomProject = {
                          ...project,
                          processes: project.processes.map((p) =>
                            p.id === next.id ? next : p,
                          ),
                        }
                        onChange(
                          projects.map((item) =>
                            item.id === project.id ? updatedProject : item,
                          ),
                          updatedProject,
                        )
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </article>
        )
      })}
      {celebration && (
        <ProjectCelebration
          project={celebration}
          resolveAssignee={(process) =>
            resolveNickname(
              process.assigneeEmail,
              process.assigneeName,
              process.assigneeId,
            )
          }
          onClose={() => setCelebrating(null)}
          onArchive={() => {
            if (
              !celebration.processes.length ||
              !celebration.processes.every((p) => p.completed)
            )
              return
            const archived: RoomProject = {
              ...celebration,
              archivedAt: new Date().toISOString(),
            }
            onChange(
              projects.map((p) => (p.id === celebration.id ? archived : p)),
              archived,
            )
            setCelebrating(null)
          }}
        />
      )}
      {editing && (
        <ProjectEditor
          project={editing === 'new' ? undefined : editing}
          people={people}
          maxProcesses={maxProcesses}
          isExpiredPremium={isExpiredPremium}
          onRequestUpgrade={onRequestUpgrade}
          onClose={() => setEditing(null)}
          onSave={(project) => {
            onChange(
              editing === 'new'
                ? [...projects, project]
                : projects.map((p) => (p.id === project.id ? project : p)),
              project,
            )
            setEditing(null)
          }}
        />
      )}
      {confirmProjectAction && (
        <Modal
          title={
            confirmProjectAction.mode === 'permanent'
              ? l('ยืนยันลบโปรเจกต์ถาวร', 'Permanently Delete Project')
              : l('ยืนยันลบโปรเจกต์', 'Move Project to Trash')
          }
          onClose={() => setConfirmProjectAction(null)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: '#334155', lineHeight: 1.6 }}>
              {confirmProjectAction.mode === 'permanent'
                ? l(
                    `ลบโปรเจกต์ "${confirmProjectAction.project.name}" ถาวรทันทีหรือไม่? การกระทำนี้ไม่สามารถกู้คืนได้`,
                    `Permanently delete "${confirmProjectAction.project.name}" now? This cannot be undone.`,
                  )
                : l(
                    `ต้องการลบโปรเจกต์ "${confirmProjectAction.project.name}" หรือไม่? (จะเก็บไว้ใน "ประวัติ" 7 วันและสามารถกู้คืนได้)`,
                    `Move "${confirmProjectAction.project.name}" to History trash? It will be kept for 7 days and can be restored.`,
                  )}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setConfirmProjectAction(null)}
              >
                {l('ยกเลิก', 'Cancel')}
              </button>
              <button
                type="button"
                className="room-delete-button"
                onClick={() => {
                  const { mode, project } = confirmProjectAction
                  setConfirmProjectAction(null)
                  if (mode === 'permanent') {
                    onDeleteProject?.(project.id)
                    onChange(projects.filter((p) => p.id !== project.id))
                  } else {
                    const softDeleted: RoomProject = {
                      ...project,
                      deletedAt: new Date().toISOString(),
                    }
                    onChange(
                      projects.map((p) =>
                        p.id === project.id ? softDeleted : p,
                      ),
                      softDeleted,
                    )
                  }
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
                {confirmProjectAction.mode === 'permanent'
                  ? l('ลบถาวร', 'Delete now')
                  : l('ย้ายไปประวัติ', 'Move to trash')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}

const STEP_THEMES = [
  'blue',
  'emerald',
  'amber',
  'violet',
  'rose',
  'cyan',
] as const

function InlineDateCalendar({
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
  // Always reserve 6 weeks (42 cells) so height never jumps when switching months.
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
          <span key={`pb-${i}`} />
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
          <span key={`pt-${i}`} aria-hidden="true" />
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
          onClick={() => onChange('')}
        >
          {l('ไม่มีกำหนดส่ง', 'No due date')}
        </button>
      </div>
    </div>
  )
}

function ProjectEditor({
  project,
  people,
  maxProcesses = 7,
  isExpiredPremium = false,
  onRequestUpgrade,
  onClose,
  onSave,
}: {
  project?: RoomProject
  people: Person[]
  maxProcesses?: number
  isExpiredPremium?: boolean
  onRequestUpgrade?: () => void
  onClose: () => void
  onSave: (project: RoomProject) => void
}) {
  const { l } = useTrackingText()
  const { user, configured } = useAuth()
  const [name, setName] = useState(project?.name ?? '')
  const [description, setDescription] = useState(project?.description ?? '')
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const [processes, setProcesses] = useState<Process[]>(
    () => project?.processes.map((p) => ({ ...p })) ?? [newProcess()],
  )
  const [error, setError] = useState('')
  const [premiumUpsellOpen, setPremiumUpsellOpen] = useState(false)
  const [lookupStatus, setLookupStatus] = useState<Record<string, string>>({})
  const [inviteChecked, setInviteChecked] = useState<Record<string, boolean>>(
    () => {
      const initial: Record<string, boolean> = {}
      for (const p of project?.processes ?? []) {
        if (!p.assigneeId && p.assigneeEmail) initial[p.id] = true
      }
      return initial
    },
  )
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map())
  const prevPositions = useRef<Map<string, number> | null>(null)
  const savedScrollLeft = useRef<number | null>(null)

  // Allow mouse wheel vertical scroll to slide process cards horizontally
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
  }, [processes])

  const lookupEmail = async (processId: string, rawEmail: string) => {
    const email = rawEmail.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLookupStatus((prev) => ({
        ...prev,
        [processId]: l('กรุณากรอกอีเมลให้ถูกต้อง', 'Enter a valid email address'),
      }))
      return
    }
    if (!user || !configured) {
      setLookupStatus((prev) => ({
        ...prev,
        [processId]: l(
          'เข้าสู่ระบบเพื่อดึงชื่อเล่นจากอีเมลอัตโนมัติ',
          'Sign in to look up nicknames by email',
        ),
      }))
      return
    }
    setLookupStatus((prev) => ({
      ...prev,
      [processId]: l('กำลังค้นหาชื่อเล่น…', 'Looking up nickname…'),
    }))
    try {
      const { lookupUserByEmail } = await import('./lib/firebase/userDirectory')
      const found = await lookupUserByEmail(email)
      if (found) {
        update(processId, {
          assigneeEmail: found.email,
          assigneeName: found.nickname,
        })
        setLookupStatus((prev) => ({
          ...prev,
          [processId]: l(
            `พบผู้ใช้แล้ว: ${found.nickname}`,
            `Found user: ${found.nickname}`,
          ),
        }))
      } else {
        setLookupStatus((prev) => ({
          ...prev,
          [processId]: l(
            'ยังไม่พบอีเมลนี้ในระบบ',
            'Email not registered yet',
          ),
        }))
      }
    } catch {
      setLookupStatus((prev) => ({
        ...prev,
        [processId]: l('ค้นหาไม่สำเร็จ ลองใหม่อีกครั้ง', 'Lookup failed'),
      }))
    }
  }
  const update = (id: string, change: Partial<Process>) =>
    setProcesses((items) =>
      items.map((p) => (p.id === id ? { ...p, ...change } : p)),
    )
  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= processes.length) return
    capturePositions()
    setProcesses((items) => {
      const next = [...items]
        ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }
  const reorder = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return
    capturePositions()
    setProcesses((items) => {
      const next = [...items]
      const [moved] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, moved)
      return next
    })
  }
  return (
    <Modal
      title={
        project
          ? l('แก้ไขโปรเจกต์', 'Edit project')
          : l('สร้างโปรเจกต์', 'Create project')
      }
      onClose={onClose}
      hideClose
      headerActions={
        <div className="form-actions project-editor-top-actions">
          <button type="button" onClick={onClose}>
            {l('ยกเลิก', 'Cancel')}
          </button>
          <button
            className="primary-action"
            type="submit"
            form="project-editor-form"
          >
            {l('บันทึก', 'Save')}
          </button>
        </div>
      }
    >
      <form
        id="project-editor-form"
        className="project-editor"
        onSubmit={(event) => {
          event.preventDefault()
          if (
            !name.trim() ||
            !processes.length ||
            processes.some(
              (p) =>
                !p.name.trim() ||
                (!p.assigneeName.trim() && !p.assigneeEmail.trim()),
            )
          ) {
            setError(
              l(
                'กรอกชื่อโปรเจกต์ ชื่อขั้นตอน และผู้รับผิดชอบทุกขั้นตอน',
                'Enter a project name, process names and an assignee for every process.',
              ),
            )
            return
          }
          onSave({
            id: project?.id ?? sceneId(),
            name: name.trim(),
            description: description.trim(),
            dueDate,
            createdAt: project?.createdAt ?? new Date().toISOString(),
            archivedAt: project?.archivedAt ?? '',
            deletedAt: project?.deletedAt ?? '',
            processes: processes.map((p) => ({
              ...p,
              name: p.name.trim(),
              status: p.status ?? (p.completed ? 'completed' : 'assigned'),
              assigneeName:
                p.assigneeName.trim() || p.assigneeEmail.trim().split('@')[0] || '',
              assigneeEmail: p.assigneeEmail.trim().toLowerCase(),
              originalDue: project?.processes.some((old) => old.id === p.id)
                ? p.originalDue
                : p.dueDate,
            })),
          })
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
              {l('ชื่อโปรเจกต์', 'Project name')}
              <input
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={l('ระบุชื่อโปรเจกต์ของคุณ...', 'Enter project name...')}
              />
            </label>
            <label>
              {l('รายละเอียด', 'Description')}
              <textarea
                rows={4}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={l(
                  'รายละเอียดสั้นๆ ของโปรเจกต์นี้...',
                  'Brief description of this project...',
                )}
              />
            </label>
          </div>
          <div className="project-meta-cal">
            <span className="project-meta-cal-label">
              {l('กำหนดส่งโปรเจกต์', 'Project due date')}
            </span>
            <InlineDateCalendar value={dueDate} onChange={setDueDate} />
          </div>
        </div>

        <section className="process-editor-section">
          <div className="process-editor-head-row">
            <h3>
              <Layers3 size={17} aria-hidden="true" />
              {l('ขั้นตอนการทำงาน', 'Work processes')} ({processes.length})
            </h3>
          </div>

          <div className="process-editor-board" ref={board}>
            {processes.map((process, index) => {
              const theme = STEP_THEMES[index % STEP_THEMES.length]
              const isExternal =
                !process.assigneeId &&
                (process.assigneeName !== '' || process.assigneeEmail !== '')
              const useEmailInvite = Boolean(inviteChecked[process.id])

              return (
                <fieldset
                  className={`project-process-editor step-theme-${theme} ${dragIndex === index ? 'is-dragging' : ''} ${dragOverIndex === index && dragIndex !== index ? 'is-drag-over' : ''}`}
                  key={process.id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(process.id, el)
                    else cardRefs.current.delete(process.id)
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
                      // Show the entire card floating under the cursor while dragging.
                      const cardEl = cardRefs.current.get(process.id)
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
                      required
                      value={process.name}
                      onChange={(e) =>
                        update(process.id, { name: e.target.value })
                      }
                      placeholder={l('ระบุชื่อขั้นตอนงาน...', 'Enter step name...')}
                    />
                  </label>

                  <label>
                    {l('รายละเอียดขั้นตอน', 'Step description')}
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={process.description ?? ''}
                      onChange={(e) =>
                        update(process.id, { description: e.target.value })
                      }
                      placeholder={l(
                        'ระบุรายละเอียดขั้นตอนงาน... (ไม่บังคับ)',
                        'Add step details... (optional)',
                      )}
                    />
                  </label>

                  <div className="step-assignee-slot">
                    <label>
                      <span className="step-field-label">
                        <UserRound size={13} aria-hidden="true" />
                        {l('ผู้รับผิดชอบ', 'Assignee')}
                      </span>
                      <select
                        value={
                          process.assigneeId || (isExternal ? 'external' : '')
                        }
                        onChange={(e) => {
                          const person = people.find(
                            (p) => p.id === e.target.value,
                          )
                          if (e.target.value === 'external') {
                            update(process.id, {
                              assigneeId: '',
                              assigneeName: ' ',
                              assigneeEmail: '',
                            })
                            setInviteChecked((prev) => ({
                              ...prev,
                              [process.id]: false,
                            }))
                            return
                          }
                          update(process.id, {
                            assigneeId: person?.id ?? '',
                            assigneeName: person?.name ?? '',
                            assigneeEmail: person?.email ?? '',
                          })
                          setInviteChecked((prev) => ({
                            ...prev,
                            [process.id]: false,
                          }))
                        }}
                      >
                        <option value="">
                          {l('เลือกผู้รับผิดชอบ', 'Select assignee')}
                        </option>
                        {people.map((p) => (
                          <option value={p.id} key={p.id}>
                            {p.name}
                            {p.email ? ` (${p.email})` : ''}
                          </option>
                        ))}
                        <option value="external">
                          {l(
                            'ระบุด้วย Email / พิมพ์ชื่อเอง',
                            'Assign by email / name',
                          )}
                        </option>
                      </select>
                    </label>

                    {isExternal && (
                      <div className="step-custom-assignee">
                        <div className="step-nickname-row">
                          <input
                            className={useEmailInvite ? 'is-greyed' : ''}
                            disabled={useEmailInvite}
                            required={!useEmailInvite}
                            placeholder={l(
                              'ชื่อเล่นผู้รับผิดชอบ',
                              'Assignee nickname',
                            )}
                            aria-label={l(
                              'ชื่อเล่นผู้รับผิดชอบ',
                              'Assignee nickname',
                            )}
                            value={
                              process.assigneeName === ' '
                                ? ''
                                : process.assigneeName
                            }
                            onChange={(e) =>
                              update(process.id, {
                                assigneeName: e.target.value || ' ',
                              })
                            }
                          />
                          <label className="step-invite-check">
                            <input
                              type="checkbox"
                              checked={useEmailInvite}
                              onChange={(e) => {
                                const checked = e.target.checked
                                setInviteChecked((prev) => ({
                                  ...prev,
                                  [process.id]: checked,
                                }))
                                if (!checked) {
                                  update(process.id, { assigneeEmail: '' })
                                  setLookupStatus((prev) => ({
                                    ...prev,
                                    [process.id]: '',
                                  }))
                                }
                              }}
                            />
                            <span>{l('เชิญด้วยเมล', 'Invite email')}</span>
                          </label>
                        </div>

                        {useEmailInvite && (
                          <div className="step-email-invite-box">
                            <div className="step-email-row">
                              <Mail size={14} aria-hidden="true" />
                              <input
                                type="email"
                                placeholder="friend@example.com"
                                aria-label={l(
                                  'อีเมลผู้รับผิดชอบ',
                                  'Assignee email',
                                )}
                                value={process.assigneeEmail}
                                onChange={(e) =>
                                  update(process.id, {
                                    assigneeEmail: e.target.value,
                                  })
                                }
                              />
                              <button
                                type="button"
                                className="step-lookup-btn"
                                aria-label={l('ดึงชื่อเล่น', 'Lookup')}
                                onClick={() =>
                                  void lookupEmail(
                                    process.id,
                                    process.assigneeEmail,
                                  )
                                }
                              >
                                <Search size={13} aria-hidden="true" />
                              </button>
                            </div>
                            {lookupStatus[process.id] && (
                              <small className="step-lookup-status">
                                {lookupStatus[process.id]}
                              </small>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="step-due-group">
                    <label>
                      <span className="step-field-label">
                        <CalendarDays size={13} aria-hidden="true" />
                        {l('กำหนดส่งของขั้นตอน', 'Process due date')}
                      </span>
                      <input
                        type="date"
                        value={process.dueDate}
                        disabled={
                          project?.processes.some((p) => p.id === process.id) ??
                          false
                        }
                        onChange={(e) =>
                          update(process.id, { dueDate: e.target.value })
                        }
                      />
                    </label>
                    {project?.processes.some((p) => p.id === process.id) ? (
                      <small className="step-hint-text">
                        {l(
                          'เปลี่ยนกำหนดส่งได้จากการ์ดขั้นตอน',
                          'Change the deadline from the process card',
                        )}
                      </small>
                    ) : (
                      <button
                        type="button"
                        className={`step-clear-due-btn ${!process.dueDate ? 'is-active' : ''}`}
                        aria-pressed={!process.dueDate}
                        onClick={() => update(process.id, { dueDate: '' })}
                      >
                        {l('ไม่มีกำหนดส่ง', 'No due date')}
                      </button>
                    )}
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
                      disabled={processes.length === 1}
                      onClick={() =>
                        setProcesses(processes.filter((p) => p.id !== process.id))
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                    <button
                      type="button"
                      className="step-nav-btn"
                      aria-label={l('เลื่อนขวา', 'Move right')}
                      disabled={index === processes.length - 1}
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
              className={`step-ghost-add-card ${processes.length >= maxProcesses && maxProcesses <= 5 ? 'is-premium-lock' : ''}`}
              onClick={() => {
                if (processes.length >= maxProcesses) {
                  if (maxProcesses <= 5) {
                    setPremiumUpsellOpen(true)
                    return
                  }
                  setError(
                    l(
                      `เพิ่มขั้นตอนได้สูงสุด ${maxProcesses} ขั้นตอนต่อโปรเจกต์`,
                      `Maximum ${maxProcesses} steps per project`,
                    ),
                  )
                  return
                }
                setError('')
                setProcesses((items) => [...items, newProcess()])
                requestAnimationFrame(() => {
                  if (board.current)
                    board.current.scrollLeft = board.current.scrollWidth
                })
              }}
            >
              <span className="step-ghost-add-inner">
                {processes.length >= maxProcesses && maxProcesses <= 5 ? (
                  <>
                    <span className="step-ghost-plus is-gold" aria-hidden="true">
                      <Crown size={22} />
                    </span>
                    <strong className="step-ghost-gold-title">
                      {l('เพิ่มขั้นตอนที่ 6+', 'Add Step 6+')}
                    </strong>
                    <span className="step-ghost-premium-hint">
                      Premium Office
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
      {premiumUpsellOpen && (
        <Modal
          title={l('ปลดล็อก Premium Office', 'Unlock Premium Office')}
          onClose={() => setPremiumUpsellOpen(false)}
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
                    'Big projects deserve more than 5 steps!',
                  )}
                </strong>
                <small style={{ color: '#92400e', fontWeight: 600 }}>
                  {isExpiredPremium
                    ? l(
                        'Gold Member ของห้องนี้หมดอายุแล้ว ต่ออายุเพื่อปลดล็อกกลับสู่ 30 ขั้นตอนทันที',
                        'Gold Member expired. Renew to restore up to 30 steps immediately.',
                      )
                    : l(
                        'ปลดล็อก Premium Office เพื่อวางแผนงานระดับมืออาชีพได้อย่างไร้ขีดจำกัด',
                        'Upgrade to Premium Office to plan complex workflows without limits.',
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
                  'สร้างขั้นตอนการทำงานละเอียดสูงสุดถึง 30 ขั้นตอนต่อโปรเจกต์',
                  'Build up to 30 detailed workflow steps per project',
                )}
              </li>
              <li>
                {l(
                  'บริหารได้สูงสุดถึง 30 โปรเจกต์พร้อมกันในห้องเดียว',
                  'Manage up to 30 active projects in a single Office',
                )}
              </li>
              <li>
                {l(
                  'รองรับทีมงานขนาดใหญ่สูงสุดถึง 35 คน',
                  'Collaborate with up to 35 team members',
                )}
              </li>
            </ul>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setPremiumUpsellOpen(false)}
              >
                {l('ไว้ทีหลัง', 'Maybe later')}
              </button>
              {onRequestUpgrade && (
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
                    setPremiumUpsellOpen(false)
                    onRequestUpgrade()
                  }}
                >
                  <Sparkles size={16} aria-hidden="true" />
                  {l('ปลดล็อก Premium Office เลย', 'Unlock Premium Office')}
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </Modal>
  )
}
