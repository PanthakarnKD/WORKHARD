import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useLocale } from './locale'
import { captureAppError } from './lib/sentry'

function ErrorMessage() {
  const { t } = useLocale()
  return (
    <main className="content" role="alert">
      <h1>{t('errorTitle')}</h1>
      <p>{t('errorText')}</p>
      <button
        type="button"
        className="primary-action"
        onClick={() => window.location.reload()}
      >
        {t('reload')}
      </button>
    </main>
  )
}

export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    captureAppError(error, { componentStack: info.componentStack })
  }

  render() {
    if (this.state.failed) return <ErrorMessage />
    return this.props.children
  }
}
