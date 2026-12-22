import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  currentPeople,
  durations,
  progress,
  statuses,
  priorities,
  type TrackingTask,
} from './model'
import { useTrackingText } from './ui'

type Column =
  | 'name'
  | 'project'
  | 'department'
  | 'priority'
  | 'status'
  | 'due'
  | 'progress'
  | 'people'
const columns: Column[] = [
  'name',
  'project',
  'department',
  'priority',
  'status',
  'due',
  'progress',
  'people',
]
function taskStatus(task: TrackingTask) {
  if (task.state === 'CANCELLED') return 'CANCELLED' as const
  if (task.state === 'CLOSED') return 'COMPLETED' as const
  return (
    task.processes.find((p) => p.status === 'PENDING_APPROVAL')?.status ??
    task.processes.find((p) => p.status === 'ON_HOLD')?.status ??
    task.processes.find(
      (p) => p.status === 'IN_PROGRESS' || p.status === 'REWORK',
    )?.status ??
    task.processes.find(
      (p) => p.status === 'WAITING' || p.status === 'PENDING_INFORMATION',
    )?.status ??
    'NOT_STARTED'
  )
}
function overdue(task: TrackingTask, now: number) {
  return (
    task.state === 'OPEN' &&
    ((task.dueDate !== null && task.dueDate < now) ||
      task.processes.some(
        (p) =>
          !['COMPLETED', 'CANCELLED'].includes(p.status) &&
          p.dueDate !== null &&
          p.dueDate < now,
      ))
  )
}
function dayStart(now: number) {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
export default function Overview({
  tasks,
  now,
}: {
  tasks: TrackingTask[]
  now: number
}) {
  const { l, status, date, duration } = useTrackingText()
  const [view, setView] = useState<
    'table' | 'calendar' | 'workload' | 'bottlenecks'
  >('table')
  const [search, setSearch] = useState(''),
    [state, setState] = useState(''),
    [priority, setPriority] = useState('')
  const [project, setProject] = useState(''),
    [department, setDepartment] = useState(''),
    [person, setPerson] = useState('')
  const [due, setDue] = useState(''),
    [minOverdue, setMinOverdue] = useState(''),
    [minHours, setMinHours] = useState('')
  const [sort, setSort] = useState<Column>('due'),
    [desc, setDesc] = useState(false)
  const [cols, setCols] = useState(columns),
    [hidden, setHidden] = useState<Column[]>([])
  const [widths, setWidths] = useState<Partial<Record<Column, number>>>({})
  const [workSort, setWorkSort] = useState<
    'active' | 'overdue' | 'average' | 'completed'
  >('active')
  const [selectedPerson, setSelectedPerson] = useState('')
  const [month, setMonth] = useState(() => new Date(now))
  const today = dayStart(now),
    tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const week = new Date(today)
  week.setDate(week.getDate() + (7 - ((week.getDay() + 6) % 7)))
  const active = tasks.filter((t) => t.state === 'OPEN')
  const metrics = [
    [l('งานทั้งหมด', 'Total tasks'), tasks.length],
    [
      l('กำลังทำ', 'In progress'),
      active.filter(
        (t) => taskStatus(t) === 'IN_PROGRESS' || taskStatus(t) === 'REWORK',
      ).length,
    ],
    [
      l('ยังไม่เริ่ม', 'Not started'),
      active.filter((t) => taskStatus(t) === 'NOT_STARTED').length,
    ],
    [
      l('เสร็จแล้ว', 'Completed'),
      tasks.filter((t) => t.state === 'CLOSED').length,
    ],
    [l('เกินกำหนด', 'Overdue'), active.filter((t) => overdue(t, now)).length],
    [
      l('ครบวันนี้', 'Due today'),
      active.filter(
        (t) =>
          t.dueDate !== null &&
          t.dueDate >= today &&
          t.dueDate < tomorrow.getTime(),
      ).length,
    ],
    [
      l('ครบสัปดาห์นี้', 'Due this week'),
      active.filter(
        (t) =>
          t.dueDate !== null &&
          t.dueDate >= today &&
          t.dueDate < week.getTime(),
      ).length,
    ],
    [
      l('พักงาน', 'On hold'),
      active.filter((t) => taskStatus(t) === 'ON_HOLD').length,
    ],
    [
      l('รออนุมัติ', 'Pending approval'),
      active.filter((t) => taskStatus(t) === 'PENDING_APPROVAL').length,
    ],
  ] as const
  const filtered = useMemo(
    () =>
      tasks.filter((t) => {
        const people = t.processes.flatMap(currentPeople)
        const haystack = [
          t.id,
          t.name,
          t.project,
          t.department,
          ...t.tags,
          ...t.processes.map((p) => p.name),
          ...people.map((p) => p.name),
        ]
          .join(' ')
          .toLowerCase()
        const maxLate = Math.max(
          0,
          ...t.processes.map((p) => durations(p, now).overdue),
          t.dueDate === null ? 0 : now - t.dueDate,
        )
        const maxAssignment = Math.max(
          0,
          ...t.processes.map((p) => durations(p, now).assignment),
        )
        return (
          haystack.includes(search.toLowerCase().trim()) &&
          (!state || taskStatus(t) === state) &&
          (!priority || t.priority === priority) &&
          (!project || t.project === project) &&
          (!department || t.department === department) &&
          (!person || people.some((p) => p.id === person)) &&
          (!due ||
            (t.dueDate !== null &&
              new Date(t.dueDate).toLocaleDateString('sv-SE') === due)) &&
          (!minOverdue || maxLate > Number(minOverdue) * 86400000) &&
          (!minHours || maxAssignment > Number(minHours) * 3600000)
        )
      }),
    [
      tasks,
      search,
      state,
      priority,
      project,
      department,
      person,
      due,
      minOverdue,
      minHours,
      now,
    ],
  )
  const sorted = [...filtered].sort((a, b) => {
    const value = (t: TrackingTask) =>
      sort === 'due'
        ? (t.dueDate ?? Number.MAX_SAFE_INTEGER)
        : sort === 'progress'
          ? progress(t)
          : sort === 'status'
            ? taskStatus(t)
            : sort === 'people'
              ? t.processes
                  .flatMap(currentPeople)
                  .map((p) => p.name)
                  .join(',')
              : t[sort]
    const x = value(a),
      y = value(b)
    return (
      (typeof x === 'number' && typeof y === 'number'
        ? x - y
        : String(x).localeCompare(String(y))) * (desc ? -1 : 1)
    )
  })
  const labels: Record<Column, string> = {
    name: l('งาน', 'Task'),
    project: l('โครงการ', 'Project'),
    department: l('แผนก', 'Department'),
    priority: l('ความสำคัญ', 'Priority'),
    status: l('สถานะ', 'Status'),
    due: l('กำหนดส่ง', 'Due'),
    progress: l('คืบหน้า', 'Progress'),
    people: l('ผู้รับผิดชอบ', 'Assignees'),
  }
  const peopleMap = new Map<
    string,
    {
      name: string
      active: number
      overdue: number
      completed: number
      waiting: number
      sum: number
      count: number
      ids: Set<string>
    }
  >()
  for (const task of tasks)
    for (const p of task.processes)
      for (const person of currentPeople(p)) {
        const entry = peopleMap.get(person.id) ?? {
          name: person.name,
          active: 0,
          overdue: 0,
          completed: 0,
          waiting: 0,
          sum: 0,
          count: 0,
          ids: new Set<string>(),
        }
        if (!entry.ids.has(task.id)) {
          if (task.state === 'OPEN') entry.active++
          if (task.state === 'CLOSED') entry.completed++
          if (overdue(task, now)) entry.overdue++
          entry.ids.add(task.id)
        }
        if (p.status === 'WAITING' || p.status === 'PENDING_INFORMATION')
          entry.waiting++
        entry.sum += durations(p, now).assignment
        entry.count++
        peopleMap.set(person.id, entry)
      }
  const workload = [...peopleMap.entries()].sort((a, b) =>
    workSort === 'average'
      ? b[1].sum / b[1].count - a[1].sum / a[1].count
      : b[1][workSort] - a[1][workSort],
  )
  const processes = tasks.flatMap((t) =>
    t.processes.map((p) => ({ task: t, p, time: durations(p, now) })),
  )
  const bottlenecks = [...processes].sort(
    (a, b) => b.time.process - a.time.process,
  )
  const grouped = new Map<
    string,
    { pending: number; late: number; extensions: number }
  >()
  for (const { p, time } of processes) {
    const row = grouped.get(p.name) ?? { pending: 0, late: 0, extensions: 0 }
    if (!['COMPLETED', 'CANCELLED'].includes(p.status)) row.pending++
    if (time.overdue > 0) row.late++
    row.extensions += p.dueHistory.length
    grouped.set(p.name, row)
  }
  const causes = new Map<string, number>()
  for (const { p, time } of processes)
    if (
      time.overdue > 0 ||
      p.status === 'WAITING' ||
      p.status === 'PENDING_INFORMATION'
    ) {
      causes.set(p.delayCause, (causes.get(p.delayCause) ?? 0) + 1)
    }
  const follow = active
    .flatMap((t) =>
      t.processes
        .filter((p) => !['COMPLETED', 'CANCELLED'].includes(p.status))
        .map((p) => ({ t, p, time: durations(p, now) })),
    )
    .filter(
      ({ p, time }) =>
        time.overdue > 0 ||
        p.status === 'WAITING' ||
        p.status === 'PENDING_APPROVAL' ||
        (p.dueDate !== null && p.dueDate - now < 3 * 86400000) ||
        time.assignment > 7 * 86400000 ||
        (p.progress === 0 && time.process > 3 * 86400000) ||
        p.dueHistory.length >= 2,
    )
  const cell = (t: TrackingTask, col: Column) => {
    switch (col) {
      case 'name':
        return (
          <Link to={'/tasks/' + t.id}>
            {t.name}
            <small>{t.id}</small>
          </Link>
        )
      case 'project':
        return t.project || '—'
      case 'department':
        return t.department || '—'
      case 'priority':
        return t.priority
      case 'status':
        return (
          <span
            className={
              'tracking-badge ' +
              (overdue(t, now)
                ? 'overdue'
                : t.state === 'OPEN' &&
                    t.dueDate !== null &&
                    t.dueDate - now < 3 * 86400000
                  ? 'due-soon'
                  : taskStatus(t).toLowerCase())
            }
          >
            {status(taskStatus(t))}
          </span>
        )
      case 'due':
        return date(t.dueDate)
      case 'progress':
        return (
          <>
            <progress value={progress(t)} max={100} /> {progress(t)}%
          </>
        )
      case 'people':
        return (
          [
            ...new Set(t.processes.flatMap(currentPeople).map((p) => p.name)),
          ].join(', ') || '—'
        )
    }
  }
  const unique = (values: string[]) => [...new Set(values.filter(Boolean))]
  return (
    <>
      <div className="tracking-metrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="tracking-tabs">
        {(['table', 'calendar', 'workload', 'bottlenecks'] as const).map(
          (v, i) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => setView(v)}
            >
              {
                [
                  l('ตารางงาน', 'Task table'),
                  l('ปฏิทิน', 'Calendar'),
                  l('ภาระงาน', 'Workload'),
                  l('งานติดขัด', 'Bottlenecks'),
                ][i]
              }
            </button>
          ),
        )}
      </div>
      {view === 'table' && (
        <>
          <div className="tracking-filters">
            <input
              placeholder={l(
                'ค้นหา ID ชื่องาน กระบวนการ หรือคน',
                'Search ID, task, process or person',
              )}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label={l('สถานะ', 'Status')}
              value={state}
              onChange={(e) => setState(e.target.value)}
            >
              <option value="">{l('ทุกสถานะ', 'All statuses')}</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {status(s)}
                </option>
              ))}
            </select>
            <select
              aria-label={l('ความสำคัญ', 'Priority')}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="">{l('ทุกความสำคัญ', 'All priorities')}</option>
              {priorities.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select
              aria-label={l('โครงการ', 'Project')}
              value={project}
              onChange={(e) => setProject(e.target.value)}
            >
              <option value="">{l('ทุกโครงการ', 'All projects')}</option>
              {unique(tasks.map((t) => t.project)).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select
              aria-label={l('แผนก', 'Department')}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="">{l('ทุกแผนก', 'All departments')}</option>
              {unique(tasks.map((t) => t.department)).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select
              aria-label={l('ผู้รับผิดชอบ', 'Assignee')}
              value={person}
              onChange={(e) => setPerson(e.target.value)}
            >
              <option value="">{l('ทุกคน', 'All people')}</option>
              {[...peopleMap].map(([id, p]) => (
                <option key={id} value={id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              aria-label={l('วันส่ง', 'Due date')}
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
            <input
              type="number"
              min="0"
              placeholder={l('เกินกำหนดมากกว่า (วัน)', 'Overdue more than (days)')}
              value={minOverdue}
              onChange={(e) => setMinOverdue(e.target.value)}
            />
            <input
              type="number"
              min="0"
              placeholder={l('ถือครองมากกว่า (ชั่วโมง)', 'Assignment over (hours)')}
              value={minHours}
              onChange={(e) => setMinHours(e.target.value)}
            />
          </div>
          <details className="column-settings">
            <summary>{l('ตั้งค่าคอลัมน์', 'Column settings')}</summary>
            {cols.map((col, index) => (
              <div key={col}>
                <label>
                  <input
                    type="checkbox"
                    checked={!hidden.includes(col)}
                    onChange={() =>
                      setHidden(
                        hidden.includes(col)
                          ? hidden.filter((c) => c !== col)
                          : [...hidden, col],
                      )
                    }
                  />{' '}
                  {labels[col]}
                </label>
                <input
                  aria-label={labels[col] + ' width'}
                  type="number"
                  min="80"
                  max="500"
                  value={widths[col] ?? 150}
                  onChange={(e) =>
                    setWidths({
                      ...widths,
                      [col]: Math.max(
                        80,
                        Math.min(500, Number(e.target.value)),
                      ),
                    })
                  }
                />
                <button
                  disabled={!index}
                  onClick={() => {
                    const next = [...cols]
                    ;[next[index - 1], next[index]] = [
                      next[index],
                      next[index - 1],
                    ]
                    setCols(next)
                  }}
                >
                  ↑
                </button>
              </div>
            ))}
          </details>
          <div className="tracking-table-wrap">
            <table className="tracking-table">
              <thead>
                <tr>
                  {cols
                    .filter((c) => !hidden.includes(c))
                    .map((c) => (
                      <th key={c} style={{ minWidth: widths[c] ?? 150 }}>
                        <button
                          onClick={() => {
                            setDesc(sort === c ? !desc : false)
                            setSort(c)
                          }}
                        >
                          {labels[c]} {sort === c ? (desc ? '↓' : '↑') : ''}
                        </button>
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((t) => (
                  <tr key={t.id}>
                    {cols
                      .filter((c) => !hidden.includes(c))
                      .map((c) => (
                        <td key={c}>{cell(t, c)}</td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!sorted.length && <p>{l('ไม่พบงาน', 'No matching tasks')}</p>}
        </>
      )}
      {view === 'calendar' && (
        <section className="tracking-section">
          <div className="section-heading">
            <button
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
              }
            >
              ‹
            </button>
            <h2>
              {month.toLocaleDateString(undefined, {
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            <button
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
              }
            >
              ›
            </button>
          </div>
          <div className="deadline-grid">
            {Array.from(
              {
                length:
                  (new Date(month.getFullYear(), month.getMonth(), 1).getDay() +
                    6) %
                  7,
              },
              (_, i) => (
                <div
                  key={'blank-' + i}
                  className="calendar-blank"
                  aria-hidden="true"
                />
              ),
            )}
            {Array.from(
              {
                length: new Date(
                  month.getFullYear(),
                  month.getMonth() + 1,
                  0,
                ).getDate(),
              },
              (_, i) => {
                const day = new Date(
                  month.getFullYear(),
                  month.getMonth(),
                  i + 1,
                )
                return (
                  <div key={i}>
                    <strong>{i + 1}</strong>
                    {tasks
                      .filter(
                        (t) =>
                          t.dueDate !== null &&
                          new Date(t.dueDate).toDateString() ===
                            day.toDateString(),
                      )
                      .map((t) => (
                        <Link key={t.id} to={'/tasks/' + t.id}>
                          {t.name}
                        </Link>
                      ))}
                    {tasks.flatMap((t) =>
                      t.processes
                        .filter(
                          (p) =>
                            p.dueDate !== null &&
                            new Date(p.dueDate).toDateString() ===
                              day.toDateString(),
                        )
                        .map((p) => (
                          <Link key={t.id + p.id} to={'/tasks/' + t.id}>
                            {p.name} · {t.name}
                          </Link>
                        )),
                    )}
                  </div>
                )
              },
            )}
          </div>
        </section>
      )}
      {view === 'workload' && (
        <section className="tracking-section">
          <select
            value={workSort}
            onChange={(e) => setWorkSort(e.target.value as typeof workSort)}
          >
            <option value="active">
              {l('เรียงตามงานปัจจุบัน', 'Sort by active')}
            </option>
            <option value="overdue">{l('เกินกำหนด', 'Overdue')}</option>
            <option value="average">
              {l('ถือครองเฉลี่ย', 'Average assignment')}
            </option>
            <option value="completed">{l('เสร็จแล้ว', 'Completed')}</option>
          </select>
          {workload.map(([id, p]) => (
            <div className="workload-row" key={id}>
              <button
                onClick={() =>
                  setSelectedPerson(selectedPerson === id ? '' : id)
                }
              >
                {p.name}
              </button>
              <span>
                {l('กำลังทำ', 'Active')} {p.active} · {l('เสร็จ', 'Completed')}{' '}
                {p.completed} · {l('เกิน', 'Overdue')} {p.overdue} ·{' '}
                {l('รอ', 'Waiting')} {p.waiting} · {duration(p.sum / p.count)}
              </span>
              {selectedPerson === id &&
                tasks
                  .filter((t) => p.ids.has(t.id))
                  .map((t) => (
                    <Link key={t.id} to={'/tasks/' + t.id}>
                      {t.name}
                    </Link>
                  ))}
            </div>
          ))}
        </section>
      )}
      {view === 'bottlenecks' && (
        <section className="tracking-section">
          <h2>{l('งานที่ต้องติดตาม', 'Needs attention')}</h2>
          {follow.map(({ t, p, time }) => (
            <div className="workload-row" key={t.id + p.id}>
              <Link to={'/tasks/' + t.id}>
                {t.name} · {p.name}
              </Link>
              <span>
                {status(p.status)} · {l('เกิน', 'Overdue')}{' '}
                {duration(time.overdue)} · {l('เลื่อน', 'Extensions')}{' '}
                {p.dueHistory.length}
              </span>
            </div>
          ))}
          <h2>{l('ระยะเวลากระบวนการ', 'Process duration')}</h2>
          {bottlenecks.map(({ task, p, time }) => (
            <div className="bottleneck-bar" key={task.id + p.id}>
              <Link to={'/tasks/' + task.id}>
                {p.name} · {task.name}
              </Link>
              <progress
                max={Math.max(1, bottlenecks[0]?.time.process ?? 1)}
                value={time.process}
              />
              <small>
                {duration(time.process)} · {p.delayCause}
              </small>
            </div>
          ))}
          <h2>
            {l('กระบวนการค้างและเลื่อนกำหนด', 'Pending processes and extensions')}
          </h2>
          {[...grouped]
            .sort((a, b) => b[1].pending - a[1].pending)
            .map(([name, row]) => (
              <div key={name} className="workload-row">
                <strong>{name}</strong>
                <span>
                  {l('ค้าง', 'Pending')} {row.pending} · {l('เคยเกิน', 'Overdue')}{' '}
                  {row.late} · {l('เลื่อน', 'Extensions')} {row.extensions}
                </span>
              </div>
            ))}
          <h2>{l('สาเหตุที่ระบุ', 'Recorded delay causes')}</h2>
          {[...causes].map(([cause, count]) => (
            <p key={cause}>
              {
                {
                  UNKNOWN: l('ยังไม่ระบุ', 'Unknown'),
                  ASSIGNEE: l('ผู้รับผิดชอบ', 'Assignee'),
                  INFORMATION: l('รอข้อมูล', 'Information'),
                  EXTERNAL: l('ปัจจัยภายนอก', 'External'),
                }[cause]
              }{' '}
              · {count}
            </p>
          ))}
          <h2>{l('เหตุผลเลื่อนกำหนด', 'Deadline change reasons')}</h2>
          {processes.flatMap(({ task, p }) =>
            p.dueHistory.map((c, i) => (
              <p key={task.id + p.id + i}>
                {p.name} · {c.reason}
              </p>
            )),
          )}
        </section>
      )}
    </>
  )
}
