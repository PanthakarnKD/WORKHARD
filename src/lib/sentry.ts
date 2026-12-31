import * as Sentry from '@sentry/react'

let initialized = false

/**
 * Initializes Sentry error monitoring automatically when `VITE_SENTRY_DSN` is configured.
 * Safe no-op in local development / test environments without a DSN.
 */
export function initSentry(): void {
  if (initialized) return
  const dsn = (import.meta.env.VITE_SENTRY_DSN as string | undefined)?.trim()
  if (!dsn) return
  initialized = true
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.1,
    replaysOnErrorSampleRate: 0,
    ignoreErrors: [
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
      'ChunkLoadError',
    ],
  })
}

export function captureAppError(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  if (!initialized) return
  Sentry.captureException(error, context ? { extra: context } : undefined)
}
