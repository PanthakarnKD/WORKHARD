import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Crown } from 'lucide-react'
import { useLocale } from './locale'
import { firebaseConfig } from './lib/firebase/config'
import PlanBadge from './PlanBadge'
import './admin.css'

export default function DemoAdminPage() {
  const { t, locale } = useLocale()
  const [search, setSearch] = useState('')
  const result = useQuery({
    queryKey: ['demo-members'],
    enabled: firebaseConfig.missing.length === 0,
    retry: false,
    queryFn: async () =>
      (await import('./lib/firebase/demoData')).listDemoMembers(),
  })
  const filtered = (result.data ?? []).filter((member) =>
    `${member.nickname} ${member.id}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  )
  return (
    <div className="content">
      <div className="eyebrow">Firebase</div>
      <h1>{t('demoAdmin')}</h1>
      <p className="local-notice">{t('demoDataNote')}</p>
      <section className="firebase-card demo-admin">
        <div className="demo-tools">
          <label className="demo-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('searchMembers')}
              aria-label={t('searchMembers')}
            />
          </label>
          <button
            className="primary-action"
            disabled={result.isFetching || !!firebaseConfig.missing.length}
            onClick={() => result.refetch()}
          >
            {t('refresh')}
          </button>
        </div>
        {firebaseConfig.missing.length ? (
          <p>{t('configMissing')}</p>
        ) : result.isFetching ? (
          <p role="status">{t('loading')}</p>
        ) : result.isError ? (
          <p className="form-error" role="alert">
            {t('loadDemoError')}
          </p>
        ) : filtered.length ? (
          <div className="local-list">
            {filtered.map((member) => (
              <article className="local-item" key={member.id}>
                <span
                  className={`shortcut-icon ${member.plan === 'gold' ? 'yellow' : 'blue'}`}
                >
                  {member.plan === 'gold' ? (
                    <Crown size={20} />
                  ) : (
                    <Search size={20} />
                  )}
                </span>
                <div className="local-item-copy">
                  <h2>{member.nickname}</h2>
                  <small>
                    {t('expires')}{' '}
                    {Number.isNaN(Date.parse(member.expiresAt))
                      ? '—'
                      : new Intl.DateTimeFormat(
                          locale === 'th' ? 'th-TH' : 'en',
                          { dateStyle: 'medium' },
                        ).format(new Date(member.expiresAt))}
                  </small>
                </div>
                <PlanBadge plan={member.plan} />
              </article>
            ))}
          </div>
        ) : (
          <p>{t('noDemoData')}</p>
        )}
      </section>
    </div>
  )
}
