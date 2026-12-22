import { useState } from 'react'

const KEY = 'workhard-tracking-workdays'
export function businessDays(start: number, end: number, weekdays: number[]) {
  if (end < start || !weekdays.length) return 0
  const a = new Date(start),
    b = new Date(end)
  const first = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const last = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  const count = Math.floor((last - first) / 86400000) + 1
  const weeks = Math.floor(count / 7)
  let result = weeks * new Set(weekdays).size
  for (let i = 0; i < count % 7; i++)
    if (weekdays.includes((a.getDay() + i) % 7)) result++
  return result
}
export function useBusinessCalendar() {
  const [days, setDays] = useState<number[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
      return Array.isArray(value)
        ? [
            ...new Set(
              value.filter(
                (d): d is number => Number.isInteger(d) && d >= 0 && d <= 6,
              ),
            ),
          ]
        : []
    } catch {
      return []
    }
  })
  const update = (next: number[]) => {
    setDays(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* Calendar preference remains in memory. */
    }
  }
  return { days, update }
}
