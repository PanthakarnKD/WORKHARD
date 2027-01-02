import type { ReactNode } from 'react'

export default function EmptyState({
  icon,
  title,
  description,
  steps,
  actions,
}: {
  icon: ReactNode
  title: string
  description: string
  steps?: string[]
  actions?: ReactNode
}) {
  return (
    <section className="ui-empty-state" role="region" aria-label={title}>
      <div className="ui-empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {steps && steps.length > 0 && (
        <div className="ui-empty-steps">
          {steps.map((step, i) => (
            <span className="ui-empty-step" key={step}>
              {i + 1}. {step}
            </span>
          ))}
        </div>
      )}
      {actions && <div className="ui-empty-actions">{actions}</div>}
    </section>
  )
}
