import { describe, expect, it } from 'vitest'
import {
  changeStatus,
  durations,
  emptyProcess,
  hasCycle,
  isReady,
  overdueTime,
  progress,
  type TrackingTask,
} from './model'
import { businessDays } from './calendar'

const actor = { id: 'test', name: 'Test' }
function task(): TrackingTask {
  return {
    id: 'test-task',
    name: 'Test',
    description: '',
    project: '',
    department: '',
    priority: 'MEDIUM',
    createdBy: actor,
    createdAt: 0,
    updatedAt: 0,
    startDate: null,
    dueDate: null,
    originalDue: null,
    state: 'OPEN',
    closedAt: null,
    tags: [],
    watchers: [],
    notes: '',
    attachments: [],
    processes: [],
    dueHistory: [],
  }
}
describe('tracking calculations', () => {
  it('counts only configured working days across weeks', () => {
    const monday = new Date(2026, 11, 21, 12).getTime()
    const nextMonday = new Date(2026, 11, 28, 12).getTime()
    expect(businessDays(monday, nextMonday, [1, 2, 3, 4, 5])).toBe(6)
    expect(businessDays(monday, nextMonday, [])).toBe(0)
  })
  it('blocks a sequential process until its predecessor is complete', () => {
    const a = emptyProcess('A', actor, 0),
      b = { ...emptyProcess('B', actor, 0), mode: 'SEQUENTIAL' as const }
    const t = { ...task(), processes: [a, b] }
    expect(isReady(t, b)).toBe(false)
    expect(() => changeStatus(t, b.id, 'IN_PROGRESS', actor, 100)).toThrow(
      'DEPENDENCY_BLOCKED',
    )
    const next = changeStatus(t, a.id, 'COMPLETED', actor, 100)
    expect(isReady(next, b)).toBe(true)
  })
  it('detects cycles including sequential dependencies', () => {
    const a = emptyProcess('A', actor, 0),
      b = { ...emptyProcess('B', actor, 0), mode: 'SEQUENTIAL' as const }
    expect(
      hasCycle({ ...task(), processes: [{ ...a, dependencies: [b.id] }, b] }),
    ).toBe(true)
  })
  it('measures working and waiting intervals separately', () => {
    const p = emptyProcess('A', actor, 0)
    p.status = 'COMPLETED'
    p.statusHistory = [
      { status: 'NOT_STARTED', at: 0, actor },
      { status: 'IN_PROGRESS', at: 100, actor },
      { status: 'WAITING', at: 300, actor },
      { status: 'IN_PROGRESS', at: 600, actor },
      { status: 'COMPLETED', at: 800, actor },
    ]
    expect(durations(p, 1000)).toMatchObject({
      process: 700,
      working: 400,
      waiting: 300,
    })
  })
  it('retains overdue time before a deadline extension', () => {
    const changes = [
      {
        original: 100,
        previous: 100,
        next: 400,
        at: 250,
        actor,
        reason: 'Delay',
      },
    ]
    expect(overdueTime(100, changes, 400, 500)).toBe(250)
    expect(overdueTime(100, changes, 400, 200)).toBe(100)
  })
  it('calculates weighted progress', () => {
    const a = { ...emptyProcess('A', actor, 0), progress: 100, weight: 3 }
    const b = { ...emptyProcess('B', actor, 0), progress: 0, weight: 1 }
    expect(progress({ ...task(), processes: [a, b] })).toBe(75)
  })
})
