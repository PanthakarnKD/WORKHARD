import { Users, X } from 'lucide-react'
import { useLocale } from './locale'

export default function TeamPanel({ onClose }: { onClose: () => void }) {
  const { t } = useLocale()
  return (
    <aside className="team-panel" aria-label={t('teamOnline')}>
      <div className="team-panel-header">
        <span className="team-heading-icon">
          <Users size={19} />
        </span>
        <h2>{t('teamOnline')}</h2>
        <button
          className="icon-button team-close"
          onClick={onClose}
          aria-label={t('hideTeam')}
        >
          <X size={18} />
        </button>
      </div>
      <div className="team-empty" role="status">
        <span className="team-empty-icon">
          <Users size={24} />
        </span>
        <strong>{t('presenceUnavailable')}</strong>
        <p>{t('presenceText')}</p>
      </div>
    </aside>
  )
}
