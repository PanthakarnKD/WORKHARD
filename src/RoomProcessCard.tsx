import { useState } from 'react'
import {
  CalendarDays,
  CalendarClock,
  History,
  MessageSquareText,
  Pencil,
  UserRound,
} from 'lucide-react'
import Modal from './Modal'
import { sceneId } from './roomScene'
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
  const [dialog, setDialog] = useState<'update' | 'due' | null>(null)
  const [author, setAuthor] = useState('')
  const [text, setText] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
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
  const toneClass = process.completed
    ? 'is-done'
    : late > 0
      ? 'is-overdue'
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
        <label
          className={
            'process-check-pill ' +
            (process.completed ? 'is-checked ' : '') +
            (!canToggleCompleted ? 'is-locked' : '')
          }
          title={
            !canToggleCompleted
              ? l(
                  'ติ๊กเสร็จแล้วได้เฉพาะงานที่คุณได้รับมอบหมาย',
                  'Only the assignee or a project manager can mark this complete',
                )
              : undefined
          }
        >
          <input
            type="checkbox"
            checked={process.completed}
            disabled={!canToggleCompleted}
            onChange={(e) =>
              onChange({ ...process, completed: e.target.checked })
            }
          />
          <span className="process-check-visual" aria-hidden="true">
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
        <button type="button" onClick={() => open('update')}>
          <Pencil size={13} aria-hidden="true" />
          <span>
            {compact
              ? l('อัปเดตงาน / Update', 'Post update')
              : l('อัปเดตงาน', 'Post update')}
          </span>
        </button>
        <button type="button" onClick={() => open('due')}>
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
      {dialog && (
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
