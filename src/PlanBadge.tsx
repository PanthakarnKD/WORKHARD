import { Crown } from 'lucide-react'
import { useLocale } from './locale'
import type { DemoPlan } from './localWorkspace'

export default function PlanBadge({ plan }: { plan: DemoPlan }) {
  const { t } = useLocale()
  return (
    <span className={`plan-badge ${plan}`}>
      {plan === 'gold' && <Crown size={13} />}
      {t(plan === 'gold' ? 'goldPlan' : 'memberPlan')}
    </span>
  )
}
