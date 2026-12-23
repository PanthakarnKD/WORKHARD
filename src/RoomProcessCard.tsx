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
}: {
  process: RoomProcess
  index: number
  onChange: (process: RoomProcess) => void
  compact?: boolean
  assigneeDisplayName?: string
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
  return (
    <article
      className={'room-process-card' + (compact ? ' compact-process' : '')}
    >
      <div className="process-card-heading">
        <div>
          <small>
            {compact ? l('ขั้นตอน / Process', 'Process') : l('ขั้นตอน', 'Process')}{' '}
            {index + 1}
          </small>
          <h3>{process.name}</h3>
        </div>
        <label className="process-check">
          <input
            type="checkbox"
            checked={process.completed}
            onChange={(e) =>
              onChange({ ...process, completed: e.target.checked })
            }
          />
          {l('เสร็จแล้ว', 'Completed')}
        </label>
      </div>
      <p>
        {compact && <UserRound size={16} aria-hidden="true" />}
        {compact
          ? l('ผู้รับผิดชอบ / Assignee', 'Assignee')
          : l('ผู้รับผิดชอบ', 'Assignee')}
        : <strong>{displayName}</strong>
        {process.assigneeEmail && (
          <>
            {' '}
            <small>({process.assigneeEmail})</small>
          </>
        )}
      </p>
      <div className={'process-due ' + (late || postponed ? 'changed' : '')}>
        {compact && <CalendarDays size={17} aria-hidden="true" />}
        {process.dueDate ? (
          <>
            <div>
              {compact
                ? l('กำหนดส่ง / Due date', 'Due date')
                : l('กำหนดส่ง', 'Due')}
              : <strong>{process.dueDate}</strong>
            </div>
            {postponed && (
              <small>
                {l('กำหนดส่งเดิม', 'Original due')}: {process.originalDue || '—'}
              </small>
            )}
          </>
        ) : (
          <div>{l('ยังไม่มีกำหนดส่ง', 'No due date')}</div>
        )}
        {late > 0 && (
          <strong className="process-late">
            {l('เลยกำหนดส่งมาแล้ว', 'Overdue by')} {late} {l('วัน', 'days')}
          </strong>
        )}
      </div>
      <div className="process-card-actions">
        <button onClick={() => open('update')}>
          {compact && <Pencil size={15} aria-hidden="true" />}
          {compact
            ? l('อัปเดตงาน / Update', 'Post update')
            : l('อัปเดตงาน', 'Post update')}
        </button>
        <button onClick={() => open('due')}>
          {compact && <CalendarClock size={15} aria-hidden="true" />}
          {process.dueDate
            ? compact
              ? l('เลื่อนกำหนดส่ง / Postpone', 'Postpone')
              : l('เลื่อนกำหนดส่ง', 'Postpone')
            : l('ตั้งกำหนดส่ง', 'Set due date')}
        </button>
      </div>
      {process.updates.length > 0 && (
        <details className="process-history">
          <summary>
            {compact && <MessageSquareText size={15} aria-hidden="true" />}
            {compact
              ? l('อัปเดตงาน / Updates', 'Work updates')
              : l('อัปเดตงาน', 'Work updates')}{' '}
            ({process.updates.length})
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
            {compact && <History size={15} aria-hidden="true" />}
            {compact
              ? l('ประวัติกำหนดส่ง / History', 'Deadline history')
              : l('ประวัติกำหนดส่ง', 'Deadline history')}{' '}
            ({process.deadlineChanges.length})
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
