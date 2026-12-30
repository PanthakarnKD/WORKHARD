import type { DemoPlan } from '../localWorkspace'

export const personalTaskLimits: Record<DemoPlan, number> = {
  member: 3,
  gold: 30,
}

export const personalStepLimits: Record<DemoPlan, number> = {
  member: 5,
  gold: 30,
}

export function canCreatePersonalTask(plan: DemoPlan, created: number) {
  return created < personalTaskLimits[plan]
}
