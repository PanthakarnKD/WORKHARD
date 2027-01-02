import { useState } from 'react'
import {
  CalendarDays,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileText,
  History,
  MessageSquareText,
  Pencil,
  Play,
  RotateCcw,
  UserRound,
} from 'lucide-react'
import Modal from './Modal'
import {
  normalizeProcessStatus,
  sceneId,
  type NormalizedProcessStatus,
} from './roomScene'
import {
  changeProcessDue,
  overdueDays,
  type RoomProcess,
} from './roomProcessDates'
import { useTrackingText } from './tracking/ui'

export default function RoomProcessCard({
  process,
  index,
  onChange,
  compact = false,
  assigneeDisplayName,
  canToggleCompleted = true,
}: {
  process: RoomProcess
  index: number
  onChange: (process: RoomProcess) => void
  compact?: boolean
  assigneeDisplayName?: string
  canToggleCompleted?: boolean
}) {
  const { l } = useTrackingText()
  const displayName = assigneeDisplayName || process.assigneeName
  const [dialog, setDialog] = useState<
    'update' | 'due' | 'detail' | 'confirm_accept' | 'confirm_complete' | null
  >(null)
  const [author, setAuthor] = useState('')
  const [text, setText] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const savedStatus: NormalizedProcessStatus = normalizeProcessStatus(
    process.status,
    process.completed,
  )

  const statusMeta: Record<
    NormalizedProcessStatus,
    { label: string; icon: React.ReactNode }
  > = {
    assigned: {
      label: l('มอบหมายงาน', 'Assigned'),
      icon: <ClipboardCheck size={13} aria-hidden="true" />,
    },
    in_progress: {
      label: l('กำลังดำเนินการ', 'In progress'),
      icon: <Clock3 size={13} aria-hidden="true" />,
    },
    completed: {
      label: l('สำเร็จ', 'Completed'),
      icon: <CheckCircle2 size={13} aria-hidden="true" />,
    },
  }

  const updateStatus = (next: NormalizedProcessStatus) => {
    onChange({
      ...process,
      status: next,
      completed: next === 'completed',
    })
  }

  const late = process.completed ? 0 : overdueDays(process.dueDate)
  const postponed = process.deadlineChanges.some((change) =>
    Boolean(change.previous),
  )
  const open = (kind: 'update' | 'due') => {
    setAuthor(displayName)
    setText('')
    setDate('')
    setError('')
    setDialog(kind)
  }
  const toneClass =
    savedStatus === 'completed' || process.completed
      ? 'is-done'
      : late > 0
        ? 'is-overdue'
        : savedStatus === 'in_progress'
          ? 'is-status-progress'
          : postponed
            ? 'is-postponed'
            : `is-step-${index % 5}`
  return (
    <article
      className={
        'room-process-card is-polished ' +
        toneClass +
        (compact ? ' compact-process' : '')
      }
    >
      <div className="process-card-heading">
        <div className="process-title-block">
          <span className="process-step-pill">
            {compact ? l('ขั้นตอน / Process', 'Process') : l('ขั้นตอน', 'Process')}{' '}
            {index + 1}
          </span>
          <h3>{process.name}</h3>
        </div>
        <span className={`process-status-current st-${savedStatus}`}>
          {statusMeta[savedStatus].icon}
          {statusMeta[savedStatus].label}
        </span>
      </div>

      {process.description?.trim() && (
        <button
          type="button"
          className="process-desc-preview"
          onClick={() => setDialog('detail')}
          title={l('คลิกเพื่อดูรายละเอียดเต็ม', 'Click to view full details')}
        >
          <span className="process-desc-clamp">{process.description}</span>
        </button>
      )}

      <div
        className={`process-status-box ${!canToggleCompleted ? 'is-locked' : ''}`}
        title={
          !canToggleCompleted
            ? l(
                'เปลี่ยนสถานะได้เฉพาะผู้ที่ได้รับมอบหมายหรือผู้ดูแลห้อง',
                'Only the assignee or a project manager can update this status',
              )
            : undefined
        }
      >
        {savedStatus === 'assigned' ? (
          canToggleCompleted ? (
            <button
              type="button"
              className="process-action-flow-btn is-accept"
              onClick={() => setDialog('confirm_accept')}
            >
              <Play size={14} aria-hidden="true" />
              <span>{l('รับงาน', 'Accept task')}</span>
            </button>
          ) : (
            <div className="process-flow-readonly is-assigned">
              <ClipboardCheck size={14} aria-hidden="true" />
              <span>
                {l('มอบหมายงานแล้ว · รอผู้รับผิดชอบกดรับงาน', 'Assigned · Waiting to accept')}
              </span>
            </div>
          )
        ) : savedStatus === 'in_progress' ? (
          canToggleCompleted ? (
            <div className="process-flow-row">
              <button
                type="button"
                className="process-action-flow-btn is-complete"
                onClick={() => setDialog('confirm_complete')}
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>{l('เปลี่ยนเป็นสำเร็จ', 'Mark completed')}</span>
              </button>
            </div>
          ) : (
            <div className="process-flow-readonly is-progress">
              <Clock3 size={14} aria-hidden="true" />
              <span>{l('กำลังดำเนินการอยู่', 'Currently in progress')}</span>
            </div>
          )
        ) : (
          <div className="process-flow-row is-done-row">
            <span className="process-flow-done-badge">
              <CheckCircle2 size={14} aria-hidden="true" />
              {l('งานสำเร็จแล้ว', 'Completed')}
            </span>
            {canToggleCompleted && (
              <button
                type="button"
                className="process-reopen-btn"
                title={l('เปลี่ยนกลับเป็นกำลังดำเนินการ', 'Revert to in progress')}
                onClick={() => updateStatus('in_progress')}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>{l('ทำต่อ', 'Reopen')}</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="process-assignee-chip">
        <span className="process-assignee-avatar" aria-hidden="true">
          <UserRound size={13} />
        </span>
        <span className="process-assignee-text">
          <small>
            {compact
              ? l('ผู้รับผิดชอบ / Assignee', 'Assignee')
              : l('ผู้รับผิดชอบ', 'Assignee')}
          </small>
          <strong>{displayName}</strong>
        </span>
        {process.assigneeEmail && (
          <small className="process-assignee-email" title={process.assigneeEmail}>
            {process.assigneeEmail}
          </small>
        )}
      </div>

      <div
        className={
          'process-due ' +
          (process.completed ? 'is-done' : late || postponed ? 'changed' : '')
        }
      >
        <span className="process-due-icon" aria-hidden="true">
          <CalendarDays size={15} />
        </span>
        <div className="process-due-copy">
          {process.dueDate ? (
            <>
              <div>
                <small>
                  {compact
                    ? l('กำหนดส่ง / Due date', 'Due date')
                    : l('กำหนดส่ง', 'Due')}
                </small>{' '}
                <strong>{process.dueDate}</strong>
              </div>
              {postponed && (
                <small className="process-due-orig">
                  {l('กำหนดส่งเดิม', 'Original due')}:{' '}
                  {process.originalDue || '—'}
                </small>
              )}
            </>
          ) : (
            <div className="process-due-none">
              {l('ยังไม่มีกำหนดส่ง', 'No due date')}
            </div>
          )}
          {late > 0 && (
            <strong className="process-late">
              {l('เลยกำหนดส่งมาแล้ว', 'Overdue by')} {late} {l('วัน', 'days')}
            </strong>
          )}
        </div>
      </div>

      <div className="process-card-actions">
        <button
          type="button"
          disabled={!canToggleCompleted}
          onClick={() => open('update')}
        >
          <Pencil size={13} aria-hidden="true" />
          <span>
            {compact
              ? l('อัปเดตงาน / Update', 'Post update')
              : l('อัปเดตงาน', 'Post update')}
          </span>
        </button>
        <button
          type="button"
          disabled={!canToggleCompleted}
          onClick={() => open('due')}
        >
          <CalendarClock size={13} aria-hidden="true" />
          <span>
            {process.dueDate
              ? compact
                ? l('เลื่อนกำหนดส่ง / Postpone', 'Postpone')
                : l('เลื่อนกำหนดส่ง', 'Postpone')
              : l('ตั้งกำหนดส่ง', 'Set due date')}
          </span>
        </button>
      </div>

      {process.updates.length > 0 && (
        <details className="process-history">
          <summary>
            <MessageSquareText size={13} aria-hidden="true" />
            <span>
              {compact
                ? l('อัปเดตงาน / Updates', 'Work updates')
                : l('อัปเดตงาน', 'Work updates')}
            </span>
            <b className="process-history-count">{process.updates.length}</b>
          </summary>
          {[...process.updates].reverse().map((entry) => (
            <div key={entry.id}>
              <strong>{entry.author}</strong>
              <small>{new Date(entry.at).toLocaleString()}</small>
              <p>{entry.text}</p>
            </div>
          ))}
        </details>
      )}
      {process.deadlineChanges.length > 0 && (
        <details className="process-history">
          <summary>
            <History size={13} aria-hidden="true" />
            <span>
              {compact
                ? l('ประวัติกำหนดส่ง / History', 'Deadline history')
                : l('ประวัติกำหนดส่ง', 'Deadline history')}
            </span>
            <b className="process-history-count">
              {process.deadlineChanges.length}
            </b>
          </summary>
          {[...process.deadlineChanges].reverse().map((entry, i) => (
            <div key={entry.at + i}>
              <strong>
                {entry.previous || '—'} → {entry.next}
              </strong>
              <small>
                {entry.by} · {new Date(entry.at).toLocaleString()}
              </small>
              {entry.reason && <p>{entry.reason}</p>}
            </div>
          ))}
        </details>
      )}
      {dialog === 'detail' && (
        <Modal
          title={`${l('ขั้นตอน', 'Process')} ${index + 1}: ${process.name}`}
          onClose={() => setDialog(null)}
        >
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span className={`process-status-current st-${savedStatus}`}>
                {statusMeta[savedStatus].icon}
                {statusMeta[savedStatus].label}
              </span>
              {displayName && (
                <span style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
                  {l('ผู้รับผิดชอบ', 'Assignee')}: {displayName}
                </span>
              )}
              {process.dueDate && (
                <span style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>
                  · {l('กำหนดส่ง', 'Due')}: {process.dueDate}
                </span>
              )}
            </div>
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
              {process.description}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="primary-action"
                onClick={() => setDialog(null)}
              >
                {l('ปิด', 'Close')}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {dialog && dialog !== 'detail' && (
        <Modal
          title={
            dialog === 'update'
              ? l('อัปเดตงาน', 'Post update')
              : l('เปลี่ยนกำหนดส่ง', 'Change due date')
          }
          onClose={() => setDialog(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!author.trim() || (dialog === 'update' && !text.trim()))
                return
              const at = new Date().toISOString()
              try {
                onChange(
                  dialog === 'update'
                    ? {
                      ...process,
                      updates: [
                        ...process.updates,
                        {
                          id: sceneId(),
                          author: author.trim(),
                          text: text.trim(),
                          at,
                        },
                      ],
                    }
                    : changeProcessDue(
                      process,
                      date,
                      author.trim(),
                      text.trim(),
                      at,
                    ),
                )
                setDialog(null)
              } catch {
                setError(
                  l(
                    'เลือกวันที่หลังจากกำหนดส่งปัจจุบัน',
                    'Choose a date after the current deadline.',
                  ),
                )
              }
            }}
          >
            <label>
              {l('ชื่อผู้บันทึก', 'Author name')}
              <input
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </label>
            {dialog === 'due' && (
              <label>
                {l('กำหนดส่งใหม่', 'New due date')}
                <input
                  required
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
            )}
            <label>
              {dialog === 'update'
                ? l(
                  'กำลังทำอะไรอยู่ / กำลังรออะไร',
                  'What are you working on or waiting for?',
                )
                : l('เหตุผล (ไม่บังคับ)', 'Reason (optional)')}
              <textarea
                required={dialog === 'update'}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <div className="form-actions">
              <button type="button" onClick={() => setDialog(null)}>
                {l('ยกเลิก', 'Cancel')}
              </button>
              <button className="primary-action">{l('บันทึก', 'Save')}</button>
            </div>
          </form>
        </Modal>
      )}
      {(dialog === 'confirm_accept' || dialog === 'confirm_complete') && (
        <Modal
          title={
            dialog === 'confirm_accept'
              ? l('ยืนยันการรับงาน', 'Confirm accept task')
              : l('ยืนยันการทำงานสำเร็จ', 'Confirm task completion')
          }
          onClose={() => setDialog(null)}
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
                  {l('ชื่องาน / ขั้นตอน', 'Task / Step')}
                </small>
                <strong style={{ fontSize: 16, color: 'var(--navy)' }}>
                  {process.name}
                </strong>
                {displayName && (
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
                    <UserRound size={13} aria-hidden="true" />
                    {displayName}
                  </span>
                )}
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
                    color: process.description?.trim()
                      ? 'var(--ui-text)'
                      : 'var(--ui-text-muted)',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {process.description?.trim() ||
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
                      color: late ? 'var(--status-red-fg)' : 'var(--navy)',
                    }}
                  >
                    {process.dueDate || l('ยังไม่กำหนด', 'No due date')}
                  </strong>
                  {late > 0 && (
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
                      {l('เลยกำหนด', 'Overdue')} {late} {l('วัน', 'days')}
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
                onClick={() => setDialog(null)}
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
                  updateStatus(
                    dialog === 'confirm_accept' ? 'in_progress' : 'completed',
                  )
                  setDialog(null)
                }}
              >
                {dialog === 'confirm_accept' ? (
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
    </article>
  )
}
