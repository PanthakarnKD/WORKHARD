import { Link } from 'react-router-dom'
import {
  ListTodo,
  FolderKanban,
  Users,
  Bell,
  ArrowUpRight,
  Layers3,
} from 'lucide-react'
import { useLocale } from './locale'
import GoldDashboard from './GoldDashboard'

const shortcuts = [
  {
    label: 'tasks',
    description: 'tasksText',
    path: '/tasks',
    icon: ListTodo,
    color: 'coral',
  },
  {
    label: 'projects',
    description: 'projectsText',
    path: '/projects',
    icon: FolderKanban,
    color: 'yellow',
  },
  {
    label: 'members',
    description: 'membersText',
    path: '/members',
    icon: Users,
    color: 'green',
  },
  {
    label: 'notifications',
    description: 'notificationsText',
    path: '/notifications',
    icon: Bell,
    color: 'blue',
  },
] as const

export default function WorkspacePage({
  section,
  color,
}: {
  section: 'dashboard' | 'tasks' | 'projects' | 'members' | 'notifications'
  color: string
}) {
  const { t } = useLocale()
  return (
    <div className="content">
      <div className="eyebrow">{t('workspace')}</div>
      <h1>{t(section)}</h1>
      {section === 'dashboard' && (
        <>
          <GoldDashboard />
          <section className="welcome-panel">
            <div className="welcome-copy">
              <span className="welcome-label">WORKHARD</span>
              <h2>{t('overview')}</h2>
              <p>{t('intro')}</p>
            </div>
            <div className="welcome-art" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
          </section>
          <section className="explore-section">
            <h2>{t('explore')}</h2>
            <div className="shortcut-grid">
              {shortcuts.map(
                ({ label, description, path, icon: Icon, color }) => (
                  <Link className={`shortcut ${color}`} key={path} to={path}>
                    <span className={`shortcut-icon ${color}`}>
                      <Icon size={22} />
                    </span>
                    <ArrowUpRight className="shortcut-arrow" size={17} />
                    <strong>{t(label)}</strong>
                    <span className="shortcut-description">
                      {t(description)}
                    </span>
                  </Link>
                ),
              )}
            </div>
          </section>
        </>
      )}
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
