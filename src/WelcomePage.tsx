import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Crown,
  FlaskConical,
  Globe,
  LogIn,
  UserRound,
  UserRoundPlus,
} from 'lucide-react'
import { useLocale } from './locale'
import { demoLimits, useLocalWorkspace, type DemoPlan } from './localWorkspace'
import Modal from './Modal'
import Character from './Character'
import type { CharacterGender } from './characterStyle'
import ChristmasTree from './ChristmasTree'

export default function WelcomePage() {
  const { locale, setLocale, t } = useLocale()
  const { data, setPlan } = useLocalWorkspace()
  const navigate = useNavigate()
  const [register, setRegister] = useState(false)
  const [modeChange, setModeChange] = useState(0)
  const [selecting, setSelecting] = useState(false)
  const [googleNotice, setGoogleNotice] = useState(false)
  const [chosenPlan, setChosenPlan] = useState<DemoPlan | null>(null)
  const [gender, setGender] = useState<CharacterGender>(data.gender)
  const enter = (plan: DemoPlan) => {
    setPlan(plan, gender)
    setSelecting(false)
    setChosenPlan(null)
    navigate('/rooms')
  }
  const changeMode = (next: boolean) => {
    setRegister(next)
    setModeChange((count) => count + 1)
    setGoogleNotice(false)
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
        <section className="welcome-heading">
          <ChristmasTree />
          <h1>{t('welcomeTitle')}</h1>
          <p>{t('welcomeIntro')}</p>
        </section>
        <section
          className="auth-card"
          data-mode={register ? 'register' : 'login'}
        >
          <div className="auth-tabs">
            <button aria-pressed={!register} onClick={() => changeMode(false)}>
              <LogIn size={17} />
              {t('login')}
            </button>
            <button aria-pressed={register} onClick={() => changeMode(true)}>
              <UserRoundPlus size={17} />
              {t('register')}
            </button>
          </div>
          <div className="auth-panel" key={modeChange}>
            <span className="auth-icon">
              {register ? <UserRoundPlus size={23} /> : <LogIn size={23} />}
            </span>
            <h2>{t(register ? 'register' : 'login')}</h2>
            <p className="auth-notice" role="status">
              {t('accountUnavailable')}
            </p>
            <button
              className="google-button"
              onClick={() => setGoogleNotice(true)}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.52h3.24c1.9-1.75 2.98-4.33 2.98-7.37Z"
                />
                <path
                  fill="#34A853"
                  d="M12 22c2.7 0 4.97-.9 6.62-2.4l-3.24-2.52a6.02 6.02 0 0 1-9.02-3.16H3.02v2.6A10 10 0 0 0 12 22Z"
                />
                <path
                  fill="#FBBC05"
                  d="M6.36 13.92a6 6 0 0 1 0-3.84v-2.6H3.02a10 10 0 0 0 0 9.04l3.34-2.6Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 6.12c1.47 0 2.78.5 3.82 1.49l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.98 5.48l3.34 2.6A6 6 0 0 1 12 6.12Z"
                />
              </svg>
              {t('continueGoogle')}
            </button>
            {googleNotice && (
              <p className="auth-notice" role="status">
                {t('googleUnavailable')}
              </p>
            )}
            <label>
              {t('email')}
              <input type="email" disabled placeholder="name@example.com" />
            </label>
            {register && (
              <label>
                {t('nickname')}
                <input disabled placeholder={t('nickname')} />
              </label>
            )}
            <label>
              {t('password')}
              <input type="password" disabled placeholder="••••••••" />
            </label>
            <button className="primary-action" disabled>
              {t(register ? 'register' : 'login')}
            </button>
          </div>
          <div className="test-entry">
            <button onClick={() => setSelecting(true)}>
              <FlaskConical size={18} />
              {t('testApp')}
            </button>
          </div>
        </section>
      </main>
      {selecting && !chosenPlan && (
        <Modal title={t('choosePlan')} onClose={() => setSelecting(false)}>
          <p className="modal-note">{t('demoNotice')}</p>
          <div className="plan-options">
            {(['member', 'gold'] as const).map((plan) => (
              <button
                key={plan}
                className={`plan-option ${plan}`}
                onClick={() => {
                  setChosenPlan(plan)
                  setGender(data.gender)
                }}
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
      {selecting && chosenPlan && (
        <Modal
          title={t('chooseCharacter')}
          onClose={() => {
            setSelecting(false)
            setChosenPlan(null)
          }}
        >
          <div className="gender-options">
            {(['female', 'male'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={gender === option}
                onClick={() => setGender(option)}
              >
                <Character gender={option} outfit={data.outfit} />
                {t(option)}
              </button>
            ))}
          </div>
          <div className="form-actions">
            <button onClick={() => setChosenPlan(null)}>{t('cancel')}</button>
            <button
              className="primary-action"
              onClick={() => enter(chosenPlan)}
            >
              {t('continue')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
