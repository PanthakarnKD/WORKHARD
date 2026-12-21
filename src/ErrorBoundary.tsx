import { Component, type ReactNode } from 'react'
import { Button } from './components/ui/button'
import { useLocale } from './locale'

function ErrorMessage() {
  const { t } = useLocale()
  return (
    <main className="content" role="alert">
      <h1>{t('errorTitle')}</h1>
      <p>{t('errorText')}</p>
      <Button onClick={() => window.location.reload()}>{t('reload')}</Button>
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

  render() {
    if (this.state.failed) return <ErrorMessage />
    return this.props.children
  }
}
