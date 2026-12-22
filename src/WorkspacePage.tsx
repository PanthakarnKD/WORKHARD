import { Layers3 } from 'lucide-react'
import { useLocale } from './locale'
import DashboardPage from './DashboardPage'

export default function WorkspacePage({
  section,
  color,
}: {
  section: 'dashboard' | 'tasks' | 'projects' | 'members' | 'notifications'
  color: string
}) {
  const { t } = useLocale()
  if (section === 'dashboard') return <DashboardPage />
  return (
    <div className="content">
      <div className="eyebrow">{t('workspace')}</div>
      <h1>{t(section)}</h1>
      <section className="empty-card" aria-label={t('setup')}>
        <div className={`empty-icon ${color}`}>
          <Layers3 size={24} />
        </div>
        <div>
          <h2>{t('setup')}</h2>
          <p>{t('setupText')}</p>
        </div>
      </section>
    </div>
  )
}
