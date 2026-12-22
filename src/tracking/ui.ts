import { useLocale } from '../locale'
import type { TrackingStatus } from './model'

const statusNames: Record<TrackingStatus, [string, string]> = {
  NOT_STARTED: ['ยังไม่เริ่ม', 'Not started'],
  READY: ['พร้อมทำ', 'Ready'],
  ASSIGNED: ['มอบหมายแล้ว', 'Assigned'],
  IN_PROGRESS: ['กำลังทำ', 'In progress'],
  WAITING: ['รอ', 'Waiting'],
  PENDING_INFORMATION: ['รอข้อมูล', 'Pending information'],
  PENDING_APPROVAL: ['รออนุมัติ', 'Pending approval'],
  ON_HOLD: ['พักงาน', 'On hold'],
  REWORK: ['แก้ไขงาน', 'Rework'],
  COMPLETED: ['เสร็จแล้ว', 'Completed'],
  CANCELLED: ['ยกเลิก', 'Cancelled'],
}
export function useTrackingText() {
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const status = (value: TrackingStatus) =>
    statusNames[value][locale === 'th' ? 0 : 1]
  const date = (value: number | null | undefined) =>
    value == null
      ? '—'
      : new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(value)
  const duration = (ms: number) => {
    const hours = Math.floor(Math.max(0, ms) / 3600000),
      days = Math.floor(hours / 24)
    if (days)
      return l(`${days} วัน ${hours % 24} ชั่วโมง`, `${days}d ${hours % 24}h`)
    if (hours) return l(`${hours} ชั่วโมง`, `${hours}h`)
    const minutes = Math.floor(Math.max(0, ms) / 60000)
    return l(`${minutes} นาที`, `${minutes}m`)
  }
  return { l, status, date, duration }
}
export function dateInput(value: number | null) {
  if (value === null) return ''
  const d = new Date(value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export function timestamp(value: string) {
  if (!value) return null
  const result = new Date(value).getTime()
  if (!Number.isFinite(result)) throw new Error('INVALID_DATE')
  return result
}
