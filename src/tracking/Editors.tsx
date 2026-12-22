import { useState } from 'react'
import Modal from '../Modal'
import {
  priorities,
  type Actor,
  type TrackingTask,
  type TrackingProcess,
  type Priority,
  emptyProcess,
  trackingId,
  currentPeople,
} from './model'
import { dateInput, timestamp, useTrackingText } from './ui'

export function TaskEditor({
  task,
  actor,
  people,
  onClose,
  onSave,
}: {
  task?: TrackingTask
  actor: Actor
  people: Actor[]
  onClose: () => void
  onSave: (task: TrackingTask) => Promise<void>
}) {
  const { l } = useTrackingText()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <Modal
      title={task ? l('แก้ไขงาน', 'Edit task') : l('สร้างงาน', 'Create task')}
      onClose={onClose}
    >
      <form
        onSubmit={async (event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget),
            now = Date.now()
          try {
            const due = timestamp(String(form.get('due') ?? '')),
              reason = String(form.get('reason') ?? '').trim()
            if (task && task.dueDate !== due && !reason) {
              setError(
                l('กรุณาระบุเหตุผลเปลี่ยนกำหนดส่ง', 'Enter a deadline change reason'),
              )
              return
            }
            const next: TrackingTask = {
              id: task?.id ?? '',
              name: String(form.get('name')).trim(),
              description: String(form.get('description') ?? ''),
              project: String(form.get('project') ?? '').trim(),
              department: String(form.get('department') ?? '').trim(),
              priority: form.get('priority') as Priority,
              createdBy: task?.createdBy ?? actor,
              createdAt: task?.createdAt ?? now,
              updatedAt: now,
              startDate: timestamp(String(form.get('start') ?? '')),
              dueDate: due,
              originalDue: task ? task.originalDue : due,
              state: task?.state ?? 'OPEN',
              closedAt: task?.closedAt ?? null,
              tags: String(form.get('tags') ?? '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
              watchers: people.filter((p) =>
                form.getAll('watchers').includes(p.id),
              ),
              notes: String(form.get('notes') ?? ''),
              attachments: task?.attachments ?? [],
              processes: task?.processes ?? [],
              dueHistory: task?.dueHistory ?? [],
            }
            if (!next.name) throw new Error('NAME_REQUIRED')
            if (task && due !== task.dueDate)
              next.dueHistory = [
                ...next.dueHistory,
                {
                  original: task.originalDue,
                  previous: task.dueDate,
                  next: due,
                  at: now,
                  actor,
                  reason,
                },
              ]
            setBusy(true)
            await onSave(next)
            onClose()
          } catch (error) {
            setError(
              error instanceof Error && error.message === 'PERSONAL_TASK_LIMIT'
                ? l(
                    'ถึงขีดจำกัดงานส่วนตัวของสมาชิกแล้ว',
                    'Your personal task limit has been reached.',
                  )
                : l(
                    'บันทึกไม่สำเร็จ ตรวจการเชื่อมต่อหรือโหลดงานใหม่',
                    'Save failed. Check the connection or reload the task.',
                  ),
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        <label>
          {l('ชื่องาน', 'Task name')}
          <input
            name="name"
            required
            maxLength={160}
            defaultValue={task?.name}
          />
        </label>
        <label>
          {l('รายละเอียด', 'Description')}
          <textarea name="description" defaultValue={task?.description} />
        </label>
        <label>
          {l('โครงการ', 'Project')}
          <input name="project" defaultValue={task?.project} />
        </label>
        <label>
          {l('แผนก', 'Department')}
          <input name="department" defaultValue={task?.department} />
        </label>
        <label>
          {l('ความสำคัญ', 'Priority')}
          <select name="priority" defaultValue={task?.priority ?? 'MEDIUM'}>
            {priorities.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          {l('เริ่ม', 'Start')}
          <input
            type="datetime-local"
            name="start"
            defaultValue={dateInput(task?.startDate ?? null)}
          />
        </label>
        <label>
          {l('กำหนดส่ง', 'Due')}
          <input
            type="datetime-local"
            name="due"
            defaultValue={dateInput(task?.dueDate ?? null)}
          />
        </label>
        {task && (
          <label>
            {l('เหตุผลเปลี่ยนกำหนดส่ง', 'Deadline change reason')}
            <input name="reason" />
          </label>
        )}
        <label>
          {l('แท็ก คั่นด้วยจุลภาค', 'Tags, comma separated')}
          <input name="tags" defaultValue={task?.tags.join(', ')} />
        </label>
        <label>
          {l('ผู้ติดตาม', 'Watchers')}
          <select
            multiple
            name="watchers"
            defaultValue={task?.watchers.map((p) => p.id) ?? []}
          >
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {l('หมายเหตุ', 'Notes')}
          <textarea name="notes" defaultValue={task?.notes} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" onClick={onClose}>
            {l('ยกเลิก', 'Cancel')}
          </button>
          <button className="primary-action" disabled={busy}>
            {l('บันทึก', 'Save')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function ProcessEditor({
  process,
  task,
  actor,
  people,
  onClose,
  onSave,
}: {
  process?: TrackingProcess
  task: TrackingTask
  actor: Actor
  people: Actor[]
  onClose: () => void
  onSave: (p: TrackingProcess) => Promise<void>
}) {
  const { l } = useTrackingText()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <Modal
      title={
        process
          ? l('แก้ไขกระบวนการ', 'Edit process')
          : l('เพิ่มกระบวนการ', 'Add process')
      }
      onClose={onClose}
    >
      <form
        onSubmit={async (event) => {
          event.preventDefault()
          const f = new FormData(event.currentTarget),
            now = Date.now()
          try {
            const base = process ?? emptyProcess('', actor, now)
            const due = timestamp(String(f.get('due') ?? '')),
              reason = String(f.get('reason') ?? '').trim()
            const assigned = people.filter((p) =>
              f.getAll('people').includes(p.id),
            )
            const oldIds = currentPeople(base)
              .map((p) => p.id)
              .sort()
              .join(',')
            const changed =
              oldIds !==
              assigned
                .map((p) => p.id)
                .sort()
                .join(',')
            if (
              process &&
              (due !== base.dueDate || (changed && base.assignments.length)) &&
              !reason
            ) {
              setError(
                l(
                  'กรุณาระบุเหตุผลเปลี่ยนกำหนดหรือผู้รับผิดชอบ',
                  'Enter a reason for deadline or assignment changes',
                ),
              )
              return
            }
            const lines = String(f.get('checklist') ?? '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean)
            const next: TrackingProcess = {
              ...base,
              name: String(f.get('name')).trim(),
              description: String(f.get('description') ?? ''),
              priority: f.get('priority') as Priority,
              startDate: timestamp(String(f.get('start') ?? '')),
              dueDate: due,
              originalDue: process ? base.originalDue : due,
              estimateMinutes: Number(f.get('estimate')),
              weight: Number(f.get('weight')),
              mode: f.get('mode') === 'SEQUENTIAL' ? 'SEQUENTIAL' : 'PARALLEL',
              dependencies: f.getAll('deps').map(String),
              checklist: lines.map(
                (text) =>
                  base.checklist.find((c) => c.text === text) ?? {
                    id: trackingId(),
                    text,
                    done: false,
                  },
              ),
              notes: String(f.get('notes') ?? ''),
              delayCause: f.get('cause') as TrackingProcess['delayCause'],
              assignments: changed
                ? [
                    ...base.assignments,
                    { people: assigned, at: now, actor, reason },
                  ]
                : base.assignments,
              status:
                changed &&
                assigned.length &&
                base.assignments.length &&
                !['COMPLETED', 'CANCELLED'].includes(base.status)
                  ? 'ASSIGNED'
                  : base.status,
              statusHistory:
                changed &&
                assigned.length &&
                base.assignments.length &&
                !['COMPLETED', 'CANCELLED'].includes(base.status)
                  ? [
                      ...base.statusHistory,
                      { status: 'ASSIGNED', at: now, actor },
                    ]
                  : base.statusHistory,
              dueHistory:
                process && due !== base.dueDate
                  ? [
                      ...base.dueHistory,
                      {
                        original: base.originalDue,
                        previous: base.dueDate,
                        next: due,
                        at: now,
                        actor,
                        reason,
                      },
                    ]
                  : base.dueHistory,
            }
            if (!next.name) throw new Error('NAME_REQUIRED')
            setBusy(true)
            await onSave(next)
            onClose()
          } catch {
            setError(
              l(
                'บันทึกไม่ได้ ตรวจการเชื่อมต่อหรือ Dependency',
                'Could not save. Check connection and dependencies.',
              ),
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        <label>
          {l('ชื่อกระบวนการ', 'Process name')}
          <input name="name" required defaultValue={process?.name} />
        </label>
        <label>
          {l('รายละเอียด', 'Description')}
          <textarea name="description" defaultValue={process?.description} />
        </label>
        <label>
          {l('ผู้รับผิดชอบ', 'Assignees')}
          <select
            multiple
            name="people"
            defaultValue={
              process ? currentPeople(process).map((p) => p.id) : []
            }
          >
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {l('ความสำคัญ', 'Priority')}
          <select name="priority" defaultValue={process?.priority ?? 'MEDIUM'}>
            {priorities.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          {l('เริ่ม', 'Start')}
          <input
            type="datetime-local"
            name="start"
            defaultValue={dateInput(process?.startDate ?? null)}
          />
        </label>
        <label>
          {l('กำหนดส่ง', 'Due')}
          <input
            type="datetime-local"
            name="due"
            defaultValue={dateInput(process?.dueDate ?? null)}
          />
        </label>
        <label>
          {l('เวลาคาดการณ์ (นาที)', 'Estimate (minutes)')}
          <input
            type="number"
            name="estimate"
            min="0"
            defaultValue={process?.estimateMinutes ?? 0}
          />
        </label>
        <label>
          {l('น้ำหนัก', 'Weight')}
          <input
            type="number"
            name="weight"
            min="0.01"
            step="any"
            defaultValue={process?.weight ?? 1}
            required
          />
        </label>
        <label>
          {l('รูปแบบ', 'Mode')}
          <select name="mode" defaultValue={process?.mode ?? 'PARALLEL'}>
            <option value="PARALLEL">{l('ขนาน', 'Parallel')}</option>
            <option value="SEQUENTIAL">
              {l('ต่อจากขั้นก่อนหน้า', 'Sequential')}
            </option>
          </select>
        </label>
        <label>
          {l('สาเหตุล่าช้า', 'Delay cause')}
          <select name="cause" defaultValue={process?.delayCause ?? 'UNKNOWN'}>
            <option value="UNKNOWN">{l('ยังไม่ระบุ', 'Unknown')}</option>
            <option value="ASSIGNEE">{l('ผู้รับผิดชอบ', 'Assignee')}</option>
            <option value="INFORMATION">
              {l('รอข้อมูล', 'Waiting for information')}
            </option>
            <option value="EXTERNAL">{l('ปัจจัยภายนอก', 'External')}</option>
          </select>
        </label>
        <label>
          {l('ขึ้นกับกระบวนการ', 'Dependencies')}
          <select
            multiple
            name="deps"
            defaultValue={process?.dependencies ?? []}
          >
            {task.processes
              .filter((p) => p.id !== process?.id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          {l('Checklist หนึ่งรายการต่อบรรทัด', 'Checklist, one per line')}
          <textarea
            name="checklist"
            defaultValue={process?.checklist.map((c) => c.text).join('\n')}
          />
        </label>
        <label>
          {l('หมายเหตุ', 'Notes')}
          <textarea name="notes" defaultValue={process?.notes} />
        </label>
        {process && (
          <label>
            {l('เหตุผลเปลี่ยนแปลง', 'Change reason')}
            <input name="reason" />
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" onClick={onClose}>
            {l('ยกเลิก', 'Cancel')}
          </button>
          <button className="primary-action" disabled={busy}>
            {l('บันทึก', 'Save')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
