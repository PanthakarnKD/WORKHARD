import { useEffect, useRef, useState } from 'react'
import { Crown } from 'lucide-react'
import Character from './Character'
import { useLocalWorkspace } from './localWorkspace'
import { useLocale } from './locale'
import type { AuthUser } from './authContext'

const SPLASH_DURATION_MS = 3000

export default function AppSplashScreen({
  user,
  onComplete,
}: {
  user: AuthUser
  onComplete: () => void
}) {
  const { data } = useLocalWorkspace()
  const { locale } = useLocale()
  const [fading, setFading] = useState(false)
  const onCompleteRef = useRef(onComplete)
  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const totalMs = prefersReduced ? 350 : SPLASH_DURATION_MS
    const fadeTimer = window.setTimeout(
      () => setFading(true),
      Math.max(50, totalMs - 360),
    )
    const doneTimer = window.setTimeout(() => {
      onCompleteRef.current()
    }, totalMs)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        onCompleteRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const displayName =
    data.nickname?.trim() ||
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    'User'
  const isGold = data.plan === 'gold'

  return (
    <div
      className={`app-splash-screen ${fading ? 'is-fading' : ''}`}
      role="status"
      aria-live="polite"
      onClick={() => onCompleteRef.current()}
      title={locale === 'th' ? 'คลิกเพื่อข้าม' : 'Click to skip'}
    >
      <div className="app-splash-card">
        <div className="app-splash-brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <strong>WORKHARD</strong>
        </div>

        <div className={`app-splash-stage ${isGold ? 'is-gold' : ''}`}>
          <div className="app-splash-spotlight" aria-hidden="true" />
          <div className="app-splash-avatar-wrap">
            <Character gender={data.gender} outfit={data.outfit} />
          </div>
          <div className="app-splash-pedestal" aria-hidden="true" />
        </div>

        <div className="app-splash-identity">
          {isGold && (
            <span className="app-splash-gold-pill">
              <Crown size={13} aria-hidden="true" />
              Gold Member
            </span>
          )}
          <h2>{displayName}</h2>
          <p className="app-splash-email">{user.email}</p>
        </div>

        <div className="app-splash-loader">
          <div className="app-splash-bar-track">
            <div className="app-splash-bar-fill" />
          </div>
          <span className="app-splash-hint">
            {locale === 'th'
              ? 'กำลังเตรียมพื้นที่ทำงานของคุณ… (แตะเพื่อข้าม)'
              : 'Preparing your workspace… (tap to skip)'}
          </span>
        </div>
      </div>
    </div>
  )
}
