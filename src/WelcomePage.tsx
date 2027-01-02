import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Crown,
  FlaskConical,
  Globe,
  LogIn,
  MailCheck,
  RefreshCw,
  UserRound,
  UserRoundPlus,
  X,
} from 'lucide-react'
import { useLocale, type MessageKey } from './locale'
import { demoLimits, useLocalWorkspace, type DemoPlan } from './localWorkspace'
import { useAuth } from './authContext'
import { checkActionRateLimit, sanitizeEmailInput } from './lib/security'
import { TERMS_VERSION } from './lib/legalConfig'
import {
  loadRecentAccounts,
  removeRecentAccount,
  type RecentAccount,
} from './lib/recentAccounts'
import Modal from './Modal'
import Character from './Character'
import type { CharacterGender } from './characterStyle'

function authMessageKey(error: unknown): MessageKey {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : error instanceof Error
        ? error.message
        : ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'authInvalidCredential'
    case 'auth/email-already-in-use':
      return 'authEmailInUse'
    case 'auth/weak-password':
      return 'authWeakPassword'
    case 'auth/invalid-email':
      return 'authInvalidEmail'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'authPopupClosed'
    case 'auth/unauthorized-domain':
      return 'authUnauthorizedDomain'
    case 'auth/too-many-requests':
      return 'authTooManyRequests'
    case 'auth/not-configured':
      return 'authNotConfigured'
    default:
      return 'authGenericError'
  }
}

export default function WelcomePage() {
  const { locale, activeLocale, setLocale, t } = useLocale()
  const { data, setPlan } = useLocalWorkspace()
  const {
    user,
    configured,
    login,
    register: registerAccount,
    loginGoogle,
    resendVerification,
    resetPassword,
    refreshUser,
    signOut,
  } = useAuth()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const navigate = useNavigate()
  const [register, setRegister] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [chosenPlan, setChosenPlan] = useState<DemoPlan | null>(null)
  const [gender, setGender] = useState<CharacterGender>(data.gender)
  const [inviteBanner] = useState<{ room: string; email: string } | null>(() => {
    if (typeof window === 'undefined') return null
    const params = new URLSearchParams(window.location.search)
    const inv = params.get('invite')
    const room = (params.get('room') || '').trim().slice(0, 80)
    const invEmail = (params.get('email') || '').trim().slice(0, 160)
    if (inv || room) {
      try {
        sessionStorage.setItem('workhard-pending-invite', inv || room)
      } catch {
        // ignore
      }
      return { room, email: invEmail }
    }
    return null
  })
  const [verifiedParamNotice] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.location.search.includes('verified=1')
  })
  const [recentAccounts, setRecentAccounts] = useState<RecentAccount[]>(() =>
    loadRecentAccounts(),
  )
  const [email, setEmail] = useState(
    () => inviteBanner?.email || loadRecentAccounts()[0]?.email || '',
  )
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [termsError, setTermsError] = useState('')
  const passwordInputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [verifyNotice, setVerifyNotice] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [exiting, setExiting] = useState(false)
  const [enteringFromLogout, setEnteringFromLogout] = useState(() => {
    try {
      if (sessionStorage.getItem('workhard-welcome-enter-anim') === '1') {
        sessionStorage.removeItem('workhard-welcome-enter-anim')
        return true
      }
    } catch {
      // ignore storage errors
    }
    return false
  })
  const [resetOpen, setResetOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetMessage, setResetMessage] = useState('')
  const [resetError, setResetError] = useState('')
  const [resetBusy, setResetBusy] = useState(false)
  const exitingRef = useRef(false)

  useEffect(() => {
    if (!enteringFromLogout) return
    const timer = window.setTimeout(() => setEnteringFromLogout(false), 680)
    return () => window.clearTimeout(timer)
  }, [enteringFromLogout])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const finishAuth = useCallback(() => {
    if (exitingRef.current) return
    exitingRef.current = true
    try {
      sessionStorage.setItem('workhard-enter-anim', '1')
      sessionStorage.setItem('workhard-splash-done', '1')
    } catch {
      // ignore storage errors
    }
    setExiting(true)
    window.setTimeout(() => {
      let target = '/dashboard'
      try {
        if (sessionStorage.getItem('workhard-pending-invite')) {
          target = '/rooms?invites=1'
        }
      } catch {
        // ignore
      }
      navigate(target, { replace: true })
    }, 420)
  }, [navigate])

  // Automatically transition into the workspace as soon as a verified user signs in
  // (handles LocalWorkspaceProvider remounting cleanly on first login).
  useEffect(() => {
    if (!configured || !user || !user.emailVerified) return
    const timer = window.setTimeout(() => {
      finishAuth()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [configured, user, finishAuth])

  const checkedVerifiedUidRef = useRef<string | null>(null)
  useEffect(() => {
    if (!user || user.emailVerified) return
    if (!window.location.search.includes('verified=1')) return
    if (checkedVerifiedUidRef.current === user.uid) return
    checkedVerifiedUidRef.current = user.uid
    try {
      const url = new URL(window.location.href)
      url.searchParams.delete('verified')
      window.history.replaceState({}, '', url.pathname + url.search)
    } catch {
      // ignore
    }
    void refreshUser().then((updated) => {
      if (updated?.emailVerified) finishAuth()
    })
  }, [user, refreshUser, finishAuth])
  const enter = (plan: DemoPlan) => {
    setPlan(plan, gender)
    setSelecting(false)
    setChosenPlan(null)
    navigate('/rooms')
  }
  const changeMode = (next: boolean) => {
    setRegister(next)
    setError(null)
    if (next && !inviteBanner?.email) {
      setEmail('')
    } else if (!next && !email) {
      setEmail(inviteBanner?.email || recentAccounts[0]?.email || '')
    }
  }
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!configured) {
      setError('authNotConfigured')
      return
    }
    if (!email.trim() || !password) {
      setError('required')
      return
    }
    const cleanEmail = sanitizeEmailInput(email)
    if (register && password.length < 6) {
      setError('authWeakPassword')
      return
    }
    if (register && !acceptedTerms) {
      setTermsError(
        l(
          'กรุณาติ๊กยอมรับเงื่อนไขการใช้งาน นโยบายความเป็นส่วนตัว และนโยบายการคืนเงินก่อนสมัครสมาชิก',
          'Please accept the Terms of Service, Privacy Policy, and Refund Policy before registering.',
        ),
      )
      return
    }
    setTermsError('')
    const authGate = checkActionRateLimit('auth:submit', 6, 60_000)
    if (!authGate.allowed) {
      setError('authTooManyRequests')
      return
    }
    setBusy(true)
    setError(null)
    setVerifyNotice('')
    try {
      if (register) {
        try {
          localStorage.setItem(
            'workhard-terms-accepted',
            JSON.stringify({ at: Date.now(), version: TERMS_VERSION }),
          )
        } catch {
          // ignore
        }
        await registerAccount(cleanEmail, password, nickname, locale)
        setCooldown(60)
        setVerifyNotice(
          l(
            'ส่งลิงก์ยืนยันอีเมลแล้ว กรุณาตรวจสอบกล่องจดหมายของคุณ',
            'Verification email sent. Please check your inbox.',
          ),
        )
        return
      }
      const signed = await login(cleanEmail, password)
      if (!signed.emailVerified) {
        setVerifyNotice(
          l(
            'กรุณายืนยันอีเมลของคุณก่อนเข้าใช้งาน',
            'Please verify your email address before continuing.',
          ),
        )
        return
      }
      finishAuth()
    } catch (err) {
      setError(authMessageKey(err))
    } finally {
      setBusy(false)
    }
  }
  const handleCheckVerified = async () => {
    setBusy(true)
    setError(null)
    try {
      const updated = await refreshUser()
      if (updated?.emailVerified) {
        finishAuth()
      } else {
        setVerifyNotice(
          l(
            'ยังไม่พบการยืนยัน กรุณากดลิงก์ในอีเมลแล้วลองกดตรวจสอบอีกครั้ง',
            'Not verified yet. Click the link in your email, then try again.',
          ),
        )
      }
    } catch (err) {
      setError(authMessageKey(err))
    } finally {
      setBusy(false)
    }
  }
  const handleResendVerification = async () => {
    if (cooldown > 0) return
    setBusy(true)
    setError(null)
    try {
      await resendVerification(locale)
      setCooldown(60)
      setVerifyNotice(
        l(
          'ส่งลิงก์ยืนยันอีกครั้งแล้ว (หากไม่พบโปรดดูในโฟลเดอร์ Promotions / Spam)',
          'Verification email resent. Check Promotions or Spam if not found.',
        ),
      )
    } catch (err) {
      setError(authMessageKey(err))
    } finally {
      setBusy(false)
    }
  }
  const handleGoogle = async (loginHint?: string) => {
    if (!configured) {
      setError('authNotConfigured')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await loginGoogle(loginHint)
      finishAuth()
    } catch (err) {
      setError(authMessageKey(err))
    } finally {
      setBusy(false)
    }
  }
  const handleSelectRecent = (account: RecentAccount) => {
    if (busy || !configured) return
    setEmail(account.email)
    setError(null)
    if (account.provider === 'google') {
      void handleGoogle(account.email)
    } else {
      window.setTimeout(() => {
        passwordInputRef.current?.focus()
      }, 20)
    }
  }
  const handleRemoveRecent = (accountEmail: string) => {
    const next = removeRecentAccount(accountEmail)
    setRecentAccounts(next)
  }
  const renderAuthFace = (isRegFace: boolean) => {
    const isHidden = register !== isRegFace
    return (
      <section
        className={`auth-card auth-face ${isRegFace ? 'auth-face-back' : 'auth-face-front'}`}
        data-mode={isRegFace ? 'register' : 'login'}
        inert={isHidden}
        aria-hidden={isHidden}
      >
        <div className="auth-tabs">
          <button
            type="button"
            aria-pressed={!isRegFace}
            onClick={() => changeMode(false)}
          >
            <LogIn size={17} />
            {t('login')}
          </button>
          <button
            type="button"
            aria-pressed={isRegFace}
            onClick={() => changeMode(true)}
          >
            <UserRoundPlus size={17} />
            {t('register')}
          </button>
        </div>
        <div className="auth-panel">
          <div className="auth-panel-head">
            <span className="auth-icon">
              {isRegFace ? <UserRoundPlus size={21} /> : <LogIn size={21} />}
            </span>
            <h2>{t(isRegFace ? 'register' : 'login')}</h2>
          </div>
          {inviteBanner && !isHidden && (
            <p
              className="auth-notice"
              role="status"
              style={{
                background: '#ecfdf5',
                borderColor: '#6ee7b7',
                color: '#065f46',
              }}
            >
              {l(
                `คุณได้รับเชิญเข้าร่วมห้อง "${inviteBanner.room || 'Office'}"! เข้าสู่ระบบด้วย Google หรือลงทะเบียนเพื่อเข้าห้องได้ทันที`,
                `You're invited to "${inviteBanner.room || 'Office'}"! Sign in with Google or register to join immediately.`,
              )}
            </p>
          )}
          {user && !isHidden && (
            <p className="auth-notice" role="status">
              {t('authSignedInAs')}: {user.displayName || user.email}{' '}
              <button type="button" onClick={() => finishAuth()}>
                {t('continue')}
              </button>
            </p>
          )}
          {!configured && !isHidden && (
            <p className="auth-notice" role="status">
              {t('authNotConfigured')}
            </p>
          )}
          {!isRegFace && configured && recentAccounts.length > 0 && (
            <div className="recent-accounts-box">
              <span className="recent-accounts-label">
                {l('บัญชีที่เข้าสู่ระบบล่าสุด', 'Recent accounts')}
              </span>
              <div className="recent-accounts-list">
                {recentAccounts.map((acc) => (
                  <div className="recent-account-row" key={acc.email}>
                    <button
                      type="button"
                      className="recent-account-btn"
                      disabled={busy}
                      onClick={() => handleSelectRecent(acc)}
                    >
                      <span
                        className={`recent-account-badge ${acc.provider === 'google' ? 'is-google' : ''}`}
                        aria-hidden="true"
                      >
                        {acc.provider === 'google' ? 'G' : acc.displayName.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="recent-account-meta">
                        <strong>{acc.displayName}</strong>
                        <small>{acc.email}</small>
                      </span>
                      <span className="recent-account-connect">
                        {acc.provider === 'google'
                          ? l('เชื่อมต่อ', 'Connect')
                          : l('เลือก', 'Use')}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="recent-account-remove"
                      aria-label={l('ลบบัญชีที่จำไว้', 'Remove saved account')}
                      onClick={() => handleRemoveRecent(acc.email)}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              {t('email')}
              <input
                type="email"
                autoComplete="email"
                required
                disabled={busy || !configured}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </label>
            {isRegFace && (
              <label>
                {t('nickname')}
                <input
                  autoComplete="nickname"
                  maxLength={40}
                  disabled={busy || !configured}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder={t('nickname')}
                />
              </label>
            )}
            <label>
              {t('password')}
              <input
                ref={!isRegFace ? passwordInputRef : undefined}
                type="password"
                autoComplete={isRegFace ? 'new-password' : 'current-password'}
                required
                minLength={isRegFace ? 6 : undefined}
                disabled={busy || !configured}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </label>
            {!isRegFace && configured && (
              <div className="forgot-password-row">
                <button
                  type="button"
                  className="forgot-password-link"
                  onClick={() => {
                    setResetEmail(email)
                    setResetMessage('')
                    setResetError('')
                    setResetOpen(true)
                  }}
                >
                  {l('ลืมรหัสผ่าน?', 'Forgot password?')}
                </button>
              </div>
            )}
            {isRegFace && (
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  fontSize: 12.5,
                  lineHeight: 1.5,
                  color: '#334155',
                  cursor: 'pointer',
                  marginTop: 2,
                }}
              >
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked)
                    if (e.target.checked) setTermsError('')
                  }}
                  style={{ marginTop: 3, width: 16, height: 16, flexShrink: 0 }}
                />
                <span>
                  {l('ข้าพเจ้ายอมรับ ', 'I agree to the ')}
                  <Link to="/terms" style={{ fontWeight: 700 }}>
                    {l('เงื่อนไขการใช้งานและนโยบายคืนเงิน', 'Terms & Refund Policy')}
                  </Link>
                  {l(' และ ', ' and ')}
                  <Link to="/privacy" style={{ fontWeight: 700 }}>
                    {l('นโยบายความเป็นส่วนตัว (PDPA)', 'Privacy Policy (PDPA)')}
                  </Link>
                  {l(
                    ' รวมถึงยืนยันว่ามีอายุตามเกณฑ์หรือได้รับความยินยอมจากผู้ปกครองตามกฎหมายไทย',
                    ' and confirm legal age or parental consent under Thai law.',
                  )}
                </span>
              </label>
            )}
            {termsError && isRegFace && !isHidden && (
              <p className="form-error" role="alert">
                {termsError}
              </p>
            )}
            {error && !isHidden && (
              <p className="form-error" role="alert">
                {t(error)}
              </p>
            )}
            <button
              className="primary-action auth-submit-btn"
              type="submit"
              disabled={busy || !configured}
            >
              {t(busy ? 'signingIn' : isRegFace ? 'register' : 'login')}
            </button>
          </form>
          <div className="auth-divider" aria-hidden="true">
            <span>{l('หรือ', 'or')}</span>
          </div>
          <button
            type="button"
            className="google-button"
            disabled={busy || !configured}
            onClick={() => void handleGoogle()}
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
        </div>
        {!configured && (
          <div className="test-entry">
            <button type="button" onClick={() => setSelecting(true)}>
              <FlaskConical size={18} />
              {t('testApp')}
            </button>
          </div>
        )}
        <div className="auth-legal-links">
          <Link to="/privacy">
            {l('นโยบายความเป็นส่วนตัว', 'Privacy Policy')}
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/terms">{l('เงื่อนไขการใช้งาน', 'Terms of Service')}</Link>
        </div>
      </section>
    )
  }

  return (
    <div
      className={`welcome-screen ${exiting ? 'is-exiting' : ''} ${enteringFromLogout ? 'is-entering-from-logout' : ''}`}
    >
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
            <a
              href="https://workhard.pasework.workers.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="brand-pase-link"
            >
              by pasework
            </a>
          </span>
        </div>
        <div
          className="language-switch"
          role="group"
          aria-label={t('language')}
        >
          <Globe size={17} aria-hidden="true" />
          <span className={`lang-pill-track is-${activeLocale}`}>
            <span className="lang-pill-thumb" aria-hidden="true" />
            <button
              lang="th"
              aria-pressed={activeLocale === 'th'}
              onClick={() => setLocale('th')}
            >
              ไทย
            </button>
            <button
              lang="en"
              aria-pressed={activeLocale === 'en'}
              onClick={() => setLocale('en')}
            >
              EN
            </button>
          </span>
        </div>
      </header>
      <main className="welcome-layout">
        <section className="welcome-heading">
          <h1>{t('welcomeTitle')}</h1>
          <p>{t('welcomeIntro')}</p>
        </section>
        {verifiedParamNotice && !user && (
          <div className="welcome-invite-banner" role="status">
            <strong>
              {l('ยืนยันอีเมลเรียบร้อยแล้ว!', 'Email verified!')}
            </strong>
            <span>
              {l(
                'กรุณาเข้าสู่ระบบด้านล่างเพื่อเริ่มใช้งาน WORKHARD',
                'Please sign in below to enter WORKHARD.',
              )}
            </span>
          </div>
        )}
        {user && !user.emailVerified ? (
          <section className="auth-card" data-mode="login">
            <div className="auth-panel">
              <span className="auth-icon">
                <MailCheck size={23} />
              </span>
              <h2>{l('ยืนยันอีเมลของคุณ', 'Verify your email')}</h2>
              <p className="auth-notice" role="status">
                {l(
                  `เราส่งลิงก์ยืนยันอย่างเป็นทางการไปที่ ${user.email ?? ''} แล้ว กรุณาเปิดอีเมลและกดลิงก์เพื่อเปิดใช้งานบัญชี`,
                  `We sent an official verification link to ${user.email ?? ''}. Open the email and click the link to activate your account.`,
                )}
              </p>
              <p className="modal-note">
                {l(
                  'เคล็ดลับ: หากไม่พบในกล่องจดหมายหลัก ลองตรวจสอบในแท็บ Promotions / จดหมายขยะ (Spam)',
                  'Tip: If not in your primary inbox, check Promotions or Spam.',
                )}
              </p>
              {verifyNotice && (
                <p className="connection-success" role="status">
                  {verifyNotice}
                </p>
              )}
              {error && (
                <p className="form-error" role="alert">
                  {t(error)}
                </p>
              )}
              <button
                type="button"
                className="primary-action"
                disabled={busy}
                onClick={handleCheckVerified}
              >
                <RefreshCw size={16} aria-hidden="true" />{' '}
                {l('ฉันยืนยันอีเมลแล้ว (ตรวจสอบ)', 'I’ve verified — continue')}
              </button>
              <button
                type="button"
                className="google-button"
                disabled={busy || cooldown > 0}
                onClick={handleResendVerification}
              >
                {cooldown > 0
                  ? l(
                      `ส่งอีเมลยืนยันอีกครั้ง (${cooldown} วิ)`,
                      `Resend email (${cooldown}s)`,
                    )
                  : l('ส่งอีเมลยืนยันอีกครั้ง', 'Resend verification email')}
              </button>
              <button
                type="button"
                className="google-button"
                disabled={busy}
                onClick={async () => {
                  await signOut()
                  setVerifyNotice('')
                  setError(null)
                }}
              >
                {l('ออกจากระบบ / ใช้อีเมลอื่น', 'Sign out / use another email')}
              </button>
            </div>
            <div className="auth-legal-links">
              <Link to="/privacy">
                {l('นโยบายความเป็นส่วนตัว', 'Privacy Policy')}
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/terms">
                {l('เงื่อนไขการใช้งาน', 'Terms of Service')}
              </Link>
            </div>
          </section>
        ) : (
          <div className="auth-flip-scene">
            <div className={`auth-flip-inner ${register ? 'is-flipped' : ''}`}>
              {renderAuthFace(false)}
              {renderAuthFace(true)}
            </div>
          </div>
        )}
      </main>
      {resetOpen && (
        <Modal
          title={l('รีเซ็ตรหัสผ่าน', 'Reset password')}
          onClose={() => setResetOpen(false)}
        >
          <form
            className="auth-form"
            onSubmit={async (e) => {
              e.preventDefault()
              const clean = sanitizeEmailInput(resetEmail)
              setResetMessage('')
              setResetError('')
              if (!clean || !clean.includes('@')) {
                setResetError(
                  l('กรุณากรอกอีเมลให้ถูกต้อง', 'Please enter a valid email'),
                )
                return
              }
              const gate = checkActionRateLimit('auth:reset', 3, 60_000)
              if (!gate.allowed) {
                setResetError(
                  l(
                    `ส่งคำขอถี่เกินไป กรุณารอ ${gate.retryAfterSec} วินาที`,
                    `Too many requests. Wait ${gate.retryAfterSec}s.`,
                  ),
                )
                return
              }
              setResetBusy(true)
              try {
                await resetPassword(clean, locale)
                setResetMessage(
                  l(
                    'ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลแล้ว กรุณาตรวจสอบกล่องจดหมาย (หรือ Spam)',
                    'Password reset link sent! Check your inbox or spam folder.',
                  ),
                )
              } catch (err) {
                setResetError(t(authMessageKey(err)))
              } finally {
                setResetBusy(false)
              }
            }}
          >
            <p className="modal-note">
              {l(
                'กรอกอีเมลที่ใช้สมัครสมาชิก ระบบจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้ทันที',
                'Enter your registered email and we will send a password reset link.',
              )}
            </p>
            <label>
              Email
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="name@example.com"
                disabled={resetBusy}
              />
            </label>
            {resetMessage && (
              <p className="connection-success" role="status">
                {resetMessage}
              </p>
            )}
            {resetError && (
              <p className="form-error" role="alert">
                {resetError}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                disabled={resetBusy}
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="primary-action"
                disabled={resetBusy}
              >
                {resetBusy
                  ? l('กำลังส่ง...', 'Sending...')
                  : l('ส่งลิงก์รีเซ็ต', 'Send reset link')}
              </button>
            </div>
          </form>
        </Modal>
      )}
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
