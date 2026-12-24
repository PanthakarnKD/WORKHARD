import type { FirebaseApp } from 'firebase/app'

let initialized = false

/**
 * Optionally initializes Firebase App Check (reCAPTCHA v3) when
 * VITE_FIREBASE_APPCHECK_SITE_KEY is configured in environment variables.
 * Blocks automated bots, curl scripts, and unauthorized origins from calling Firestore.
 */
export function initAppCheckIfConfigured(app: FirebaseApp) {
  if (initialized || typeof window === 'undefined') return
  const siteKey = (
    import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY as string | undefined
  )?.trim()
  if (!siteKey) return
  initialized = true
  import('firebase/app-check')
    .then(({ initializeAppCheck, ReCaptchaV3Provider }) => {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(siteKey),
        isTokenAutoRefreshEnabled: true,
      })
    })
    .catch(() => {
      initialized = false
    })
}
