import type { DemoPlan } from '../localWorkspace'

export const personalTaskLimits: Record<DemoPlan, number> = {
  member: 10,
  gold: 100,
}

export function canCreatePersonalTask(plan: DemoPlan, created: number) {
  return created < personalTaskLimits[plan]
}
