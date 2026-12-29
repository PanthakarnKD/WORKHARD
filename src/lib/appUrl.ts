const DEFAULT_ORIGIN = 'https://workhard.pasework.workers.dev'

export function getAppOrigin(): string {
  const configured = import.meta.env.VITE_APP_URL?.trim().replace(/\/+$/, '')
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '')
  }
  return DEFAULT_ORIGIN
}
