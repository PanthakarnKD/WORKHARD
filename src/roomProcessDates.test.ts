import { expect, test } from 'vitest'
import {
  changeProcessDue,
  overdueDays,
  type RoomProcess,
} from './roomProcessDates'

const process: RoomProcess = {
  id: 'p',
  name: 'CNC',
  assigneeId: 'owner',
  assigneeName: 'Owner',
  assigneeEmail: '',
  completed: false,
  dueDate: '2026-12-20',
  originalDue: '2026-12-20',
  deadlineChanges: [],
  updates: [],
}

test('counts calendar days overdue and treats empty dates as unscheduled', () => {
  expect(overdueDays('', '2026-12-22')).toBe(0)
  expect(overdueDays('2026-12-22', '2026-12-22')).toBe(0)
  expect(overdueDays('2026-12-20', '2026-12-22')).toBe(2)
  expect(overdueDays('2026-02-30', '2026-12-22')).toBe(0)
})

test('postponements retain the original date and each change', () => {
  const first = changeProcessDue(
    process,
    '2026-12-24',
    'Owner',
    'Waiting',
    '2026-12-22T00:00:00Z',
  )
  const second = changeProcessDue(
    first,
    '2026-12-28',
    'Owner',
    '',
    '2026-12-23T00:00:00Z',
  )
  expect(second.originalDue).toBe('2026-12-20')
  expect(second.deadlineChanges.map((change) => change.previous)).toEqual([
    '2026-12-20',
    '2026-12-24',
  ])
  expect(() => changeProcessDue(second, '2026-12-25', 'Owner', '', '')).toThrow(
    'INVALID_DEADLINE',
  )
  expect(process.deadlineChanges).toHaveLength(0)
})
