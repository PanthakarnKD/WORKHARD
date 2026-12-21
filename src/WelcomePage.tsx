import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Crown, FlaskConical, Globe, UserRound } from 'lucide-react'
import { useLocale } from './locale'
import { demoLimits, useLocalWorkspace, type DemoPlan } from './localWorkspace'
import Modal from './Modal'

export default function WelcomePage() {
  const { locale, setLocale, t } = useLocale()
  const { setPlan } = useLocalWorkspace()
  const navigate = useNavigate()
  const [register, setRegister] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const enter = (plan: DemoPlan) => {
    setPlan(plan)
    setSelecting(false)
    navigate('/dashboard')
  }
  return (
    <div className="welcome-screen">
      <header className="welcome-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="brand-name">
            <strong>WORKHARD</strong>
            <small>by pasework</small>
          </span>
        </div>
        <div
          className="language-switch"
          role="group"
          aria-label={t('language')}
        >
          <Globe size={17} />
          <button
            lang="th"
            aria-pressed={locale === 'th'}
            onClick={() => setLocale('th')}
          >
            ไทย
          </button>
          <button
            lang="en"
            aria-pressed={locale === 'en'}
            onClick={() => setLocale('en')}
          >
            EN
          </button>
        </div>
      </header>
      <main className="welcome-layout">
        <section className="welcome-hero">
          <span className="welcome-label">WORKHARD</span>
          <h1>{t('welcomeTitle')}</h1>
          <p>{t('welcomeIntro')}</p>
          <div className="hero-tiles" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
        </section>
        <section className="auth-card">
          <div className="auth-tabs">
            <button aria-pressed={!register} onClick={() => setRegister(false)}>
              {t('login')}
            </button>
            <button aria-pressed={register} onClick={() => setRegister(true)}>
              {t('register')}
            </button>
          </div>
          <span className="auth-icon">
            <UserRound size={23} />
          </span>
          <h2>{t(register ? 'register' : 'login')}</h2>
          <p className="auth-notice" role="status">
            {t('accountUnavailable')}
          </p>
          <label>
            {t('email')}
            <input type="email" disabled placeholder="name@example.com" />
          </label>
          <label>
            {t('password')}
            <input type="password" disabled placeholder="••••••••" />
          </label>
          <button className="primary-action" disabled>
            {t(register ? 'register' : 'login')}
          </button>
          <div className="test-entry">
            <button onClick={() => setSelecting(true)}>
              <FlaskConical size={18} />
              {t('testApp')}
            </button>
          </div>
        </section>
      </main>
      {selecting && (
        <Modal title={t('choosePlan')} onClose={() => setSelecting(false)}>
          <p className="modal-note">{t('demoNotice')}</p>
          <div className="plan-options">
            {(['member', 'gold'] as const).map((plan) => (
              <button
                key={plan}
                className={`plan-option ${plan}`}
                onClick={() => enter(plan)}
              >
                <span className="plan-icon">
                  {plan === 'gold' ? (
                    <Crown size={22} />
                  ) : (
                    <UserRound size={22} />
                  )}
                </span>
                <span>
                  <strong>
                    {t(plan === 'gold' ? 'goldPlan' : 'memberPlan')}
                  </strong>
                  <small>
                    {demoLimits[plan].rooms} {t('planRooms')} ·{' '}
                    {demoLimits[plan].people} {t('planPeople')}
                  </small>
                  {plan === 'gold' && <small>{t('detailedDashboard')}</small>}
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
