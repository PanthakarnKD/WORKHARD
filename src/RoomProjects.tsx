import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import Modal from './Modal'
import RoomProcessCard from './RoomProcessCard'
import ProjectCelebration from './ProjectCelebration'
import { localDate } from './roomProcessDates'
import { sceneId, type RoomProject, type RoomScene } from './roomScene'
import { useTrackingText } from './tracking/ui'
import { useEmailNicknames } from './useEmailNicknames'
import { useAuth } from './authContext'

type Person = { id: string; name: string; email?: string }
type Process = RoomProject['processes'][number]

function newProcess(): Process {
  return {
    id: sceneId(),
    name: '',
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
  onChange,
}: {
  projects: RoomProject[]
  people: Person[]
  historyOpen: boolean
  onChange: (projects: RoomScene['projects']) => void
}) {
  const { l } = useTrackingText()
  const [editing, setEditing] = useState<RoomProject | 'new' | null>(null)
  const [celebrating, setCelebrating] = useState<string | null>(null)
  const resolveNickname = useEmailNicknames(
    projects.flatMap((project) =>
      project.processes.map((process) => process.assigneeEmail),
    ),
  )
  const active = projects.filter((project) => !project.archivedAt)
  const history = projects.filter((project) => project.archivedAt)
  const celebration = active.find((project) => project.id === celebrating)
  const [, setToday] = useState(localDate)
  useEffect(() => {
    const timer = window.setInterval(() => setToday(localDate()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <section className="room-projects">
      <div className="section-heading">
        <div>
          <h2>{l('โปรเจกต์และขั้นตอนงาน', 'Projects and processes')}</h2>
          <p>
            {l(
              'ติดตามงานและผู้รับผิดชอบแต่ละขั้นตอน',
              'Track work and the person responsible for each step',
            )}
          </p>
        </div>
        <button className="primary-action" onClick={() => setEditing('new')}>
          <Plus size={17} /> {l('สร้างโปรเจกต์', 'Create project')}
        </button>
      </div>
      <section
        id="room-project-history"
        className="project-history"
        hidden={!historyOpen}
      >
        <h2>
          {l('ประวัติโปรเจกต์', 'History Project')} ({history.length})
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
      </section>
      {active.length === 0 && (
        <p className="local-notice">
          {l(
            'ยังไม่มีโปรเจกต์ สร้างโปรเจกต์แรกเพื่อเพิ่มขั้นตอนงาน',
            'No projects yet. Create a project to add processes.',
          )}
        </p>
      )}
      {active.map((project) => {
        const completed = project.processes.filter((p) => p.completed).length
        const percent = project.processes.length
          ? Math.floor((completed / project.processes.length) * 100)
          : 0
        return (
          <article className="room-project-card" key={project.id}>
            <div className="section-heading">
              <div>
                <h3>{project.name}</h3>
                {project.description && <p>{project.description}</p>}
              </div>
              <button
                className="icon-button"
                aria-label={
                  l('แก้ไขโปรเจกต์', 'Edit project') + ' ' + project.name
                }
                onClick={() => setEditing(project)}
              >
                <Pencil size={16} />
              </button>
            </div>
            {project.dueDate && (
              <small>
                {l('กำหนดส่ง', 'Due')}: {project.dueDate}
              </small>
            )}
            <div className="project-progress">
              <span style={{ width: percent + '%' }} />
            </div>
            <small>
              {completed}/{project.processes.length} · {percent}%
            </small>
            {project.processes.length > 0 &&
              completed === project.processes.length && (
                <button
                  className="project-complete-button"
                  onClick={() => setCelebrating(project.id)}
                >
                  {l('โปรเจกต์สำเร็จ', 'Project complete')}
                </button>
              )}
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
                  assigneeDisplayName={resolveNickname(
                    process.assigneeEmail,
                    process.assigneeName,
                    process.assigneeId,
                  )}
                  onChange={(next) =>
                    onChange(
                      projects.map((item) =>
                        item.id === project.id
                          ? {
                            ...item,
                            processes: item.processes.map((p) =>
                              p.id === next.id ? next : p,
                            ),
                          }
                          : item,
                      ),
                    )
                  }
                />
              ))}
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
            onChange(
              projects.map((p) =>
                p.id === celebration.id
                  ? { ...p, archivedAt: new Date().toISOString() }
                  : p,
              ),
            )
            setCelebrating(null)
          }}
        />
      )}
      {editing && (
        <ProjectEditor
          project={editing === 'new' ? undefined : editing}
          people={people}
          onClose={() => setEditing(null)}
          onSave={(project) => {
            onChange(
              editing === 'new'
                ? [...projects, project]
                : projects.map((p) => (p.id === project.id ? project : p)),
            )
            setEditing(null)
          }}
        />
      )}
    </section>
  )
}

function ProjectEditor({
  project,
  people,
  onClose,
  onSave,
}: {
  project?: RoomProject
  people: Person[]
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
  const [lookupStatus, setLookupStatus] = useState<Record<string, string>>({})
  const board = useRef<HTMLDivElement>(null)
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
            'ยังไม่พบอีเมลนี้ในระบบ (กรอกชื่อเล่นชั่วคราวได้)',
            'Email not registered yet (you can enter a display name)',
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
  const move = (index: number, delta: number) =>
    setProcesses((items) => {
      const target = index + delta
      if (target < 0 || target >= items.length) return items
      const next = [...items]
        ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  return (
    <Modal
      title={
        project
          ? l('แก้ไขโปรเจกต์', 'Edit project')
          : l('สร้างโปรเจกต์', 'Create project')
      }
      onClose={onClose}
    >
      <form
        className="project-editor"
        onSubmit={(event) => {
          event.preventDefault()
          if (
            !name.trim() ||
            !processes.length ||
            processes.some((p) => !p.name.trim() || !p.assigneeName.trim())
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
            processes: processes.map((p) => ({
              ...p,
              name: p.name.trim(),
              assigneeName: p.assigneeName.trim(),
              assigneeEmail: p.assigneeEmail.trim().toLowerCase(),
              originalDue: project?.processes.some((old) => old.id === p.id)
                ? p.originalDue
                : p.dueDate,
            })),
          })
        }}
      >
        <label>
          {l('ชื่อโปรเจกต์', 'Project name')}
          <input
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New Product"
          />
        </label>
        <label>
          {l('รายละเอียด', 'Description')}
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label>
          {l('กำหนดส่ง', 'Due date')}
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </label>
        <h3>{l('ขั้นตอนการทำงาน', 'Work processes')}</h3>
        <div className="process-editor-board" ref={board}>
          {processes.map((process, index) => (
            <fieldset className="project-process-editor" key={process.id}>
              <legend>
                {l('ขั้นตอน', 'Process')} {index + 1}
              </legend>
              <label>
                {l('ชื่อขั้นตอน', 'Process name')}
                <input
                  required
                  value={process.name}
                  onChange={(e) => update(process.id, { name: e.target.value })}
                  placeholder="Design / Casting / CNC"
                />
              </label>
              <label>
                {l('ผู้รับผิดชอบ', 'Assignee')}
                <select
                  value={
                    process.assigneeId ||
                    (process.assigneeName || process.assigneeEmail
                      ? 'external'
                      : '')
                  }
                  onChange={(e) => {
                    const person = people.find((p) => p.id === e.target.value)
                    if (e.target.value === 'external') {
                      update(process.id, {
                        assigneeId: '',
                        assigneeName: ' ',
                        assigneeEmail: '',
                      })
                      return
                    }
                    update(process.id, {
                      assigneeId: person?.id ?? '',
                      assigneeName: person?.name ?? '',
                      assigneeEmail: person?.email ?? '',
                    })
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
                    {l('ระบุด้วย Email / พิมพ์ชื่อเอง', 'Assign by email / name')}
                  </option>
                </select>
              </label>
              {!process.assigneeId &&
                (process.assigneeName !== '' ||
                  process.assigneeEmail !== '') && (
                  <>
                    <label>
                      {l('อีเมลผู้รับผิดชอบ', 'Assignee email')}
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          type="email"
                          placeholder="friend@example.com"
                          value={process.assigneeEmail}
                          onChange={(e) =>
                            update(process.id, {
                              assigneeEmail: e.target.value,
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void lookupEmail(process.id, process.assigneeEmail)
                          }
                        >
                          {l('ดึงชื่อเล่น', 'Lookup')}
                        </button>
                      </div>
                    </label>
                    {lookupStatus[process.id] && (
                      <small>{lookupStatus[process.id]}</small>
                    )}
                    <label>
                      {l('ชื่อเล่นผู้รับผิดชอบ', 'Assignee nickname')}
                      <input
                        required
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
                    </label>
                  </>
                )}
              <label>
                {l('กำหนดส่งของขั้นตอน', 'Process due date')}
                <input
                  type="date"
                  value={process.dueDate}
                  disabled={
                    project?.processes.some((p) => p.id === process.id) ?? false
                  }
                  onChange={(e) =>
                    update(process.id, { dueDate: e.target.value })
                  }
                />
              </label>
              {project?.processes.some((p) => p.id === process.id) ? (
                <small>
                  {l(
                    'เปลี่ยนกำหนดส่งได้จากการ์ดขั้นตอน',
                    'Change the deadline from the process card',
                  )}
                </small>
              ) : (
                <button
                  type="button"
                  onClick={() => update(process.id, { dueDate: '' })}
                >
                  {l('ไม่มีกำหนดส่ง', 'No due date')}
                </button>
              )}
              <div className="project-editor-actions">
                <button
                  type="button"
                  aria-label={l('เลื่อนขึ้น', 'Move up')}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  aria-label={l('เลื่อนลง', 'Move down')}
                  disabled={index === processes.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown size={16} />
                </button>
                <button
                  type="button"
                  aria-label={l('ลบขั้นตอน', 'Remove process')}
                  disabled={processes.length === 1}
                  onClick={() =>
                    setProcesses(processes.filter((p) => p.id !== process.id))
                  }
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </fieldset>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setProcesses((items) => [...items, newProcess()])
            requestAnimationFrame(() => {
              if (board.current)
                board.current.scrollLeft = board.current.scrollWidth
            })
          }}
        >
          <Plus size={16} /> {l('เพิ่มขั้นตอน', 'Add process')}
        </button>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" onClick={onClose}>
            {l('ยกเลิก', 'Cancel')}
          </button>
          <button className="primary-action">{l('บันทึก', 'Save')}</button>
        </div>
      </form>
    </Modal>
  )
}
