import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { DocumentSnapshot } from 'firebase/firestore'
import { TaskEditor, ProcessEditor } from './Editors'
import {
  changeStatus,
  currentPeople,
  durations,
  isReady,
  progress,
  statuses,
  trackingId,
  type Actor,
  type TrackingTask,
  type TrackingProcess,
  type TrackingStatus,
} from './model'
import {
  createTask,
  getTask,
  listActivity,
  updateTask,
  uploadAttachment,
  type EventInput,
} from './service'
import { useTrackingText } from './ui'
import { businessDays, useBusinessCalendar } from './calendar'
import { isSafeHttpsUrl } from '../lib/validation'
import type { DemoPlan } from '../localWorkspace'

export default function TaskDetail({
  workspaceId,
  id,
  actor,
  people,
  plan = 'member',
}: {
  workspaceId: string
  id: string
  actor: Actor
  people: Actor[]
  plan?: DemoPlan
}) {
  const { l, status, date, duration } = useTrackingText()
  const calendar = useBusinessCalendar()
  const client = useQueryClient()
  const [editor, setEditor] = useState<'task' | 'process' | null>(null)
  const [processId, setProcessId] = useState('')
  const [tab, setTab] = useState<'board' | 'history'>('board')
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState(''),
    [kind, setKind] = useState(''),
    [reply, setReply] = useState('')
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const taskQuery = useQuery({
    queryKey: ['tracking-task', workspaceId, id],
    queryFn: () => getTask(workspaceId, id),
    retry: false,
  })
  const activity = useInfiniteQuery({
    queryKey: ['tracking-activity', workspaceId, id],
    initialPageParam: undefined as DocumentSnapshot | undefined,
    queryFn: ({ pageParam }) => listActivity(workspaceId, id, pageParam),
    getNextPageParam: (page) => page.cursor,
    enabled: tab === 'history',
    retry: false,
  })
  const task = taskQuery.data
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({
        queryKey: ['tracking-task', workspaceId, id],
      }),
      client.invalidateQueries({ queryKey: ['tracking-list', workspaceId] }),
      client.invalidateQueries({
        queryKey: ['tracking-activity', workspaceId, id],
      }),
    ])
  }
  const save = async (
    event: EventInput,
    edit: (current: TrackingTask, at: number) => TrackingTask,
    revision?: number,
  ) => {
    await updateTask(workspaceId, id, actor, event, (current, at) => {
      if (revision !== undefined && current.updatedAt !== revision)
        throw new Error('STALE_TASK')
      return edit(current, at)
    })
    await refresh()
  }
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(
        e instanceof Error && e.message === 'PERSONAL_TASK_LIMIT'
          ? l(
              'ถึงขีดจำกัดงานส่วนตัวของสมาชิกแล้ว',
              'Your personal task limit has been reached.',
            )
          : e instanceof Error && e.message === 'INVALID_ATTACHMENT'
            ? l(
                'ไฟล์แนบไม่ถูกต้อง (ขนาดไม่เกิน 10 MB และไม่อนุญาตไฟล์ HTML/SVG/Script/Executable)',
                'Invalid attachment (max 10 MB; HTML, SVG, script and executable files are blocked).',
              )
            : e instanceof Error && e.message === 'DEPENDENCY_BLOCKED'
            ? l(
                'กรุณาทำกระบวนการก่อนหน้าให้เสร็จ',
                'Complete the prerequisite processes first.',
              )
            : l(
                'ดำเนินการไม่สำเร็จ ตรวจการเชื่อมต่อและโหลดใหม่',
                'Action failed. Check the connection and reload.',
              ),
      )
    } finally {
      setBusy(false)
    }
  }
  if (taskQuery.isLoading)
    return <p role="status">{l('กำลังโหลด', 'Loading')}</p>
  if (!task || taskQuery.isError)
    return (
      <div role="alert">
        {l(
          'โหลดงานจาก Firestore ไม่สำเร็จ',
          'Could not load task from Firestore',
        )}{' '}
        <button onClick={() => taskQuery.refetch()}>
          {l('ลองใหม่', 'Retry')}
        </button>
      </div>
    )
  const process = task.processes.find((p) => p.id === processId)
  const editProcess = (p: TrackingProcess) => {
    setProcessId(p.id)
    setEditor('process')
  }
  const move = (index: number, delta: number) =>
    run(() =>
      save(
        { type: 'PROCESSES_REORDERED' },
        (current) => {
          const list = [...current.processes],
            other = index + delta
          if (other < 0 || other >= list.length) return current
          ;[list[index], list[other]] = [list[other], list[index]]
          return { ...current, processes: list }
        },
        task.updatedAt,
      ),
    )
  const copy = () =>
    run(async () => {
      const ids = new Map(task.processes.map((p) => [p.id, trackingId()]))
      const at = Date.now()
      const processes = task.processes.map((p) => ({
        ...p,
        id: ids.get(p.id)!,
        dependencies: p.dependencies.map((d) => ids.get(d)!).filter(Boolean),
        status: 'NOT_STARTED' as const,
        progress: 0,
        originalDue: p.dueDate,
        dueHistory: [],
        statusHistory: [{ status: 'NOT_STARTED' as const, at, actor }],
        assignments: [],
        checklist: p.checklist.map((c) => ({
          ...c,
          id: trackingId(),
          done: false,
        })),
      }))
      await createTask(
        workspaceId,
        {
          ...task,
          name: task.name + ' (copy)',
          createdBy: actor,
          state: 'OPEN',
          closedAt: null,
          originalDue: task.dueDate,
          dueHistory: [],
          processes,
        },
        plan,
      )
      await client.invalidateQueries({
        queryKey: ['tracking-list', workspaceId],
      })
    })
  const upload = async (files: FileList | null, processId = '') => {
    if (!files?.length) return
    const attachments = await Promise.all(
      Array.from(files, (file) => uploadAttachment(workspaceId, file)),
    )
    await save(
      { type: 'ATTACHMENT_ADDED', processId, attachments },
      (current) => ({
        ...current,
        ...(processId
          ? {
              processes: current.processes.map((p) =>
                p.id === processId
                  ? { ...p, attachments: [...p.attachments, ...attachments] }
                  : p,
              ),
            }
          : { attachments: [...current.attachments, ...attachments] }),
      }),
    )
  }
  const attachmentLinks = (items: TrackingTask['attachments']) =>
    items
      .filter((a) => isSafeHttpsUrl(a.url))
      .map((a) => (
        <a key={a.path} href={a.url} target="_blank" rel="noopener noreferrer">
          {a.name}{' '}
        </a>
      ))
  const deadlineList = (changes: TrackingTask['dueHistory']) =>
    changes.map((c, i) => (
      <p key={i}>
        {l('เดิม', 'Original')} {date(c.original)} · {date(c.previous)} →{' '}
        {date(c.next)} · {c.actor.name} · {date(c.at)} · {c.reason}
      </p>
    ))
  const events = activity.data?.pages.flatMap((p) => p.items) ?? []
  const visibleEvents = events.filter(
    (e) =>
      (!kind || e.type === kind) &&
      [e.type, e.text, e.actor.name]
        .join(' ')
        .toLowerCase()
        .includes(filter.toLowerCase()),
  )
  return (
    <div className="content tracking-page">
      <Link to="/tasks">← {l('งานทั้งหมด', 'All tasks')}</Link>
      <div className="section-heading">
        <div>
          <small>{task.id}</small>
          <h1>{task.name}</h1>
        </div>
        <button
          className="primary-action"
          disabled={busy}
          onClick={() => setEditor('task')}
        >
          {l('แก้ไขงาน', 'Edit task')}
        </button>
      </div>
      <p>{task.description}</p>
      <p>
        {task.project} · {task.department} · {task.priority}
      </p>
      <p>
        {l('สร้างโดย', 'Created by')} {task.createdBy.name} ·{' '}
        {date(task.createdAt)}
      </p>
      <p>
        {l('กำหนดส่ง', 'Due')} {date(task.dueDate)} · {l('เลื่อน', 'Extensions')}{' '}
        {task.dueHistory.length}
      </p>
      <progress max={100} value={progress(task)} /> {progress(task)}%
      <p>
        {task.tags.join(' · ')} {task.watchers.map((p) => p.name).join(', ')}
      </p>
      <p>{task.notes}</p>
      {attachmentLinks(task.attachments)}
      <div className="tracking-tabs">
        <label>
          {l('แนบไฟล์', 'Attach file')}{' '}
          <input
            type="file"
            multiple
            disabled={busy}
            onChange={(e) => {
              const files = e.target.files
              void run(() => upload(files))
              e.target.value = ''
            }}
          />
        </label>
        <button disabled={busy} onClick={copy}>
          {l('คัดลอกงาน', 'Copy task')}
        </button>
        {task.state === 'OPEN' ? (
          <>
            <button
              disabled={
                busy ||
                task.processes.some(
                  (p) => !['COMPLETED', 'CANCELLED'].includes(p.status),
                )
              }
              onClick={() =>
                run(() =>
                  save({ type: 'CLOSED' }, (t, at) => ({
                    ...t,
                    state: 'CLOSED',
                    closedAt: at,
                  })),
                )
              }
            >
              {l('ปิดงาน', 'Close task')}
            </button>
            <button
              disabled={busy}
              onClick={() => {
                if (window.confirm(l('ยกเลิกงานนี้?', 'Cancel this task?')))
                  void run(() =>
                    save({ type: 'CANCELLED' }, (t, at) => ({
                      ...t,
                      state: 'CANCELLED',
                      closedAt: at,
                    })),
                  )
              }}
            >
              {l('ยกเลิกงาน', 'Cancel task')}
            </button>
          </>
        ) : (
          <button
            disabled={busy}
            onClick={() =>
              run(() =>
                save({ type: 'REOPENED' }, (t) => ({
                  ...t,
                  state: 'OPEN',
                  closedAt: null,
                })),
              )
            }
          >
            {l('เปิดงานอีกครั้ง', 'Reopen')}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {deadlineList(task.dueHistory)}
      <div className="tracking-tabs">
        <button aria-pressed={tab === 'board'} onClick={() => setTab('board')}>
          {l('บอร์ดกระบวนการ', 'Process board')}
        </button>
        <button
          aria-pressed={tab === 'history'}
          onClick={() => setTab('history')}
        >
          {l('ประวัติและความคิดเห็น', 'Timeline & comments')}
        </button>
      </div>
      {tab === 'board' && (
        <section>
          <button
            className="primary-action"
            disabled={task.state !== 'OPEN'}
            onClick={() => {
              setProcessId('')
              setEditor('process')
            }}
          >
            {l('เพิ่มกระบวนการ', 'Add process')}
          </button>
          <div className="process-board">
            {task.processes.map((p, index) => {
              const time = durations(p, now),
                assignees = currentPeople(p)
              return (
                <article className="process-card" key={p.id}>
                  <div className="section-heading">
                    <h2>
                      {index + 1}. {p.name}
                    </h2>
                    <span
                      className={'tracking-badge ' + p.status.toLowerCase()}
                    >
                      {status(p.status)}
                    </span>
                  </div>
                  <p>{p.description}</p>
                  <p>
                    {assignees.map((a) => a.name).join(', ') || '—'} ·{' '}
                    {p.priority}
                  </p>
                  <p>
                    {l('กำหนดส่ง', 'Due')} {date(p.dueDate)} ·{' '}
                    {time.overdue
                      ? l('เคยเกินกำหนด', 'Overdue time') +
                        ' ' +
                        duration(time.overdue)
                      : ''}
                  </p>
                  {p.dueDate !== null && (
                    <p>
                      {p.dueDate > now
                        ? l('เหลือ', 'Remaining')
                        : l('เกินกำหนดปัจจุบัน', 'Past current due')}{' '}
                      {duration(Math.abs(p.dueDate - now))}
                    </p>
                  )}
                  <progress max={100} value={p.progress} /> {p.progress}%
                  <dl className="time-grid">
                    {[
                      [l('ถือครอง', 'Assignment'), time.assignment],
                      [l('กระบวนการ', 'Process'), time.process],
                      [l('เวลารอ', 'Waiting'), time.waiting],
                      [l('ทำงานจริง', 'Working'), time.working],
                      [l('เกินกำหนดสะสม', 'Overdue'), time.overdue],
                    ].map(([label, value]) => (
                      <div key={String(label)}>
                        <dt>{label}</dt>
                        <dd>{duration(Number(value))}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>
                    {time.started
                      ? l('เริ่มจริง', 'Started') + ' ' + date(time.started)
                      : l('งานยังไม่ได้เริ่มดำเนินการ', 'Work has not started')}
                  </p>
                  {!!assignees.length && (
                    <p>
                      {l('อยู่กับ', 'Assigned to')}{' '}
                      {assignees.map((a) => a.name).join(', ')} ·{' '}
                      {l('มาแล้ว', 'for')} {duration(time.assignment)}
                    </p>
                  )}
                  {calendar.days.length > 0 && time.started !== undefined && (
                    <p>
                      {l('วันทำการ', 'Working days')}:{' '}
                      {businessDays(
                        time.started,
                        time.finished ?? now,
                        calendar.days,
                      )}
                    </p>
                  )}
                  {time.finished && (
                    <p>
                      {l('เสร็จจริง', 'Finished')} {date(time.finished)} ·{' '}
                      {p.originalDue !== null
                        ? time.finished <= p.originalDue
                          ? l('ทันกำหนดเดิม', 'On time vs original')
                          : l('ช้ากว่ากำหนดเดิม', 'Late vs original') +
                            ' ' +
                            duration(time.finished - p.originalDue)
                        : ''}
                    </p>
                  )}
                  <label>
                    {l('สถานะ', 'Status')}{' '}
                    <select
                      disabled={busy || task.state !== 'OPEN'}
                      value={p.status}
                      onChange={(e) => {
                        const next = e.target.value as TrackingStatus
                        void run(() =>
                          save(
                            { type: 'STATUS_CHANGED', processId: p.id },
                            (t, at) => changeStatus(t, p.id, next, actor, at),
                          ),
                        )
                      }}
                    >
                      {statuses.map((s) => (
                        <option
                          key={s}
                          value={s}
                          disabled={
                            ['IN_PROGRESS', 'REWORK', 'COMPLETED'].includes(
                              s,
                            ) && !isReady(task, p)
                          }
                        >
                          {status(s)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <form
                    className="progress-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const value = Number(
                        new FormData(e.currentTarget).get('progress'),
                      )
                      void run(() =>
                        save(
                          { type: 'PROGRESS_CHANGED', processId: p.id },
                          (t) => ({
                            ...t,
                            processes: t.processes.map((x) =>
                              x.id === p.id ? { ...x, progress: value } : x,
                            ),
                          }),
                        ),
                      )
                    }}
                  >
                    <input
                      name="progress"
                      type="number"
                      min="0"
                      max="100"
                      defaultValue={p.progress}
                      key={p.progress}
                    />
                    % <button disabled={busy}>{l('อัปเดต', 'Update')}</button>
                  </form>
                  {p.checklist.map((c) => (
                    <label className="check-line" key={c.id}>
                      <input
                        type="checkbox"
                        checked={c.done}
                        disabled={busy}
                        onChange={(e) => {
                          const done = e.target.checked
                          void run(() =>
                            save(
                              {
                                type: 'CHECKLIST_CHANGED',
                                processId: p.id,
                                text: c.text,
                              },
                              (t) => ({
                                ...t,
                                processes: t.processes.map((x) =>
                                  x.id === p.id
                                    ? {
                                        ...x,
                                        checklist: x.checklist.map((i) =>
                                          i.id === c.id ? { ...i, done } : i,
                                        ),
                                      }
                                    : x,
                                ),
                              }),
                            ),
                          )
                        }}
                      />
                      {c.text}
                    </label>
                  ))}
                  <p>{p.notes}</p>
                  {attachmentLinks(p.attachments)}
                  <label>
                    {l('แนบไฟล์กระบวนการ', 'Attach to process')}{' '}
                    <input
                      type="file"
                      multiple
                      disabled={busy}
                      onChange={(e) => {
                        const files = e.target.files
                        void run(() => upload(files, p.id))
                        e.target.value = ''
                      }}
                    />
                  </label>
                  <details>
                    <summary>
                      {l('ประวัติผู้รับผิดชอบ', 'Assignment timeline')}
                    </summary>
                    {p.assignments.map((a, i) => (
                      <p key={i}>
                        {a.people.map((x) => x.name).join(', ') || '—'} ·{' '}
                        {date(a.at)} ·{' '}
                        {duration(
                          (p.assignments[i + 1]?.at ?? time.finished ?? now) -
                            a.at,
                        )}{' '}
                        · {a.reason}
                      </p>
                    ))}
                  </details>
                  <details>
                    <summary>{l('ประวัติกำหนดส่ง', 'Deadline history')}</summary>
                    {deadlineList(p.dueHistory)}
                  </details>
                  <div className="tracking-tabs">
                    <button disabled={busy} onClick={() => editProcess(p)}>
                      {l('แก้ไข', 'Edit')}
                    </button>
                    <button
                      disabled={busy || index === 0}
                      onClick={() => move(index, -1)}
                    >
                      ↑
                    </button>
                    <button
                      disabled={busy || index === task.processes.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      ↓
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            l('ลบกระบวนการนี้?', 'Remove this process?'),
                          )
                        )
                          void run(() =>
                            save(
                              {
                                type: 'PROCESS_REMOVED',
                                processId: p.id,
                                text: p.name,
                              },
                              (t) => ({
                                ...t,
                                processes: t.processes.filter(
                                  (x) => x.id !== p.id,
                                ),
                              }),
                              task.updatedAt,
                            ),
                          )
                      }}
                    >
                      {l('ลบ', 'Remove')}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}
      {tab === 'history' && (
        <section className="tracking-section">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget),
                text = String(form.get('text') ?? '').trim()
              if (!text) return
              const target = e.currentTarget
              void run(async () => {
                const files = form
                  .getAll('files')
                  .filter((f): f is File => f instanceof File && f.size > 0)
                const attachments = await Promise.all(
                  files.map((f) => uploadAttachment(workspaceId, f)),
                )
                await save(
                  {
                    type: String(form.get('category') ?? 'COMMENT'),
                    text,
                    processId: String(form.get('process') ?? ''),
                    replyTo: reply,
                    mentions: form.getAll('mentions').map(String),
                    attachments,
                  },
                  (t) => t,
                )
                target.reset()
                setReply('')
              })
            }}
          >
            <label>
              {l('ความคิดเห็น', 'Comment')}
              <textarea name="text" required />
            </label>
            <label>
              {l('ประเภทบันทึก', 'Entry type')}
              <select name="category">
                <option value="COMMENT">{l('ความคิดเห็น', 'Comment')}</option>
                <option value="MEETING">
                  {l('บันทึกประชุม', 'Meeting notes')}
                </option>
                <option value="ISSUE">{l('ปัญหา', 'Issue')}</option>
                <option value="SOLUTION">{l('แนวทางแก้ไข', 'Solution')}</option>
              </select>
            </label>
            <label>
              {l('กระบวนการ', 'Process')}
              <select name="process">
                <option value="">{l('งานหลัก', 'Task')}</option>
                {task.processes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {l('กล่าวถึงสมาชิก', 'Mention members')}
              <select multiple name="mentions">
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {l('แนบไฟล์', 'Attachments')}
              <input name="files" type="file" multiple />
            </label>
            {reply && (
              <button type="button" onClick={() => setReply('')}>
                {l('ยกเลิกการตอบ', 'Cancel reply')}
              </button>
            )}
            <button className="primary-action" disabled={busy}>
              {l('ส่งความคิดเห็น', 'Post comment')}
            </button>
          </form>
          <div className="tracking-filters">
            <input
              placeholder={l('ค้นหาประวัติ', 'Search history')}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">{l('ทุกเหตุการณ์', 'All events')}</option>
              {[...new Set(events.map((e) => e.type))].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          {activity.isLoading && <p>{l('กำลังโหลด', 'Loading')}</p>}
          {activity.isError && (
            <p role="alert">{l('โหลดประวัติไม่ได้', 'Could not load history')}</p>
          )}
          {visibleEvents.map((e) => (
            <article className="activity-entry" key={e.id}>
              <strong>{e.type}</strong> · {e.actor.name} · {date(e.at)}
              <p>{e.text}</p>
              {!!e.processId && (
                <small>
                  {task.processes.find((p) => p.id === e.processId)?.name ??
                    e.processId}
                </small>
              )}
              {!!e.mentions?.length && (
                <small>
                  @{' '}
                  {e.mentions
                    .map((id) => people.find((p) => p.id === id)?.name ?? id)
                    .join(', ')}
                </small>
              )}
              {e.replyTo && <small>↳ {e.replyTo}</small>}
              {attachmentLinks(e.attachments ?? [])}
              {['COMMENT', 'MEETING', 'ISSUE', 'SOLUTION'].includes(e.type) && (
                <button onClick={() => setReply(e.id)}>
                  {l('ตอบกลับ', 'Reply')}
                </button>
              )}
            </article>
          ))}
          {activity.hasNextPage && (
            <button onClick={() => activity.fetchNextPage()}>
              {l('โหลดเพิ่ม', 'Load more')}
            </button>
          )}
        </section>
      )}
      {editor === 'task' && (
        <TaskEditor
          task={task}
          actor={actor}
          people={people}
          onClose={() => setEditor(null)}
          onSave={(next) =>
            save({ type: 'TASK_UPDATED' }, () => next, task.updatedAt)
          }
        />
      )}
      {editor === 'process' && (
        <ProcessEditor
          process={process}
          task={task}
          actor={actor}
          people={people}
          onClose={() => setEditor(null)}
          onSave={(next) =>
            save(
              { type: 'PROCESS_UPDATED', processId: next.id },
              (t) => ({
                ...t,
                processes: process
                  ? t.processes.map((p) => (p.id === next.id ? next : p))
                  : [...t.processes, next],
              }),
              task.updatedAt,
            )
          }
        />
      )}
    </div>
  )
}
