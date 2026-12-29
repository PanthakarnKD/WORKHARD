import { useState } from 'react'
import {
  CalendarDays,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Eye,
  History,
  MessageSquareText,
  Pencil,
  UserRound,
} from 'lucide-react'
import Modal from './Modal'
import { sceneId, type ProcessStatus } from './roomScene'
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
  const [dialog, setDialog] = useState<'update' | 'due' | 'detail' | null>(null)
  const [author, setAuthor] = useState('')
  const [text, setText] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const savedStatus: ProcessStatus =
    process.status ?? (process.completed ? 'completed' : 'acknowledged')
  const [pendingStatus, setPendingStatus] = useState<ProcessStatus | null>(null)
  const draftStatus: ProcessStatus = pendingStatus ?? savedStatus

  const statusMeta = {
    acknowledged: {
      label: l('รับทราบงาน', 'Acknowledged'),
      icon: <Eye size={13} aria-hidden="true" />,
    },
    in_progress: {
      label: l('กำลังดำเนินการ', 'In progress'),
      icon: <Clock3 size={13} aria-hidden="true" />,
    },
    completed: {
      label: l('งานสำเร็จ', 'Completed'),
      icon: <CheckCircle2 size={13} aria-hidden="true" />,
    },
  } as const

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
                'เปลี่ยนสถานะได้เฉพาะงานที่คุณได้รับมอบหมาย',
                'Only the assignee or a project manager can update this status',
              )
            : undefined
        }
      >
        <div className="process-status-controls">
          <select
            className={`process-status-select st-${draftStatus}`}
            aria-label={l('สถานะงาน', 'Task status')}
            value={draftStatus}
            disabled={!canToggleCompleted}
            onChange={(e) => setPendingStatus(e.target.value as ProcessStatus)}
          >
            <option value="acknowledged">{l('รับทราบงาน', 'Acknowledged')}</option>
            <option value="in_progress">{l('กำลังดำเนินการ', 'In progress')}</option>
            <option value="completed">{l('งานสำเร็จ', 'Completed')}</option>
          </select>
          <button
            type="button"
            className={`process-status-submit st-${draftStatus}`}
            disabled={!canToggleCompleted}
            onClick={() => {
              const next = draftStatus
              setPendingStatus(null)
              onChange({
                ...process,
                status: next,
                completed: next === 'completed',
              })
            }}
          >
            {l('Submit', 'Submit')}
          </button>
        </div>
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
    </article>
  )
}
