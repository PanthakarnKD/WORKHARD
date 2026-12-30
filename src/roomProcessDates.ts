import type { RoomProject } from './roomScene'

export type RoomProcess = RoomProject['processes'][number]

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/**
 * Authoritative Asia/Bangkok (UTC+7) YYYY-MM-DD calendar date matching server `/api/daily-claim`.
 */
export function bangkokDate(offsetDays = 0, nowMs = Date.now()) {
  const shifted = new Date(nowMs + 7 * 3600 * 1000 + offsetDays * 86_400_000)
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`
}

export function msToIsoDate(stamp: number): string {
  const d = new Date(stamp)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

function dayNumber(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    return null
  return date.getTime() / 86400000
}

export function overdueDays(due: string, today = localDate()) {
  const deadline = dayNumber(due),
    current = dayNumber(today)
  return deadline === null || current === null
    ? 0
    : Math.max(0, current - deadline)
}

export function changeProcessDue(
  process: RoomProcess,
  next: string,
  by: string,
  reason: string,
  at: string,
): RoomProcess {
  if (
    dayNumber(next) === null ||
    (process.dueDate && next <= process.dueDate)
  ) {
    throw new Error('INVALID_DEADLINE')
  }
  return {
    ...process,
    dueDate: next,
    originalDue: process.originalDue || process.dueDate || next,
    deadlineChanges: [
      ...process.deadlineChanges,
      { previous: process.dueDate, next, by, reason, at },
    ],
  }
}
