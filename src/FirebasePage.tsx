import { useState } from 'react'
import { Cloud, Database } from 'lucide-react'
import { useLocale } from './locale'
import { firebaseConfig } from './lib/firebase/config'

type Result = 'idle' | 'testing' | 'success' | 'denied' | 'failed'

export default function FirebasePage() {
  const { t } = useLocale()
  const [result, setResult] = useState<Result>('idle')
  const ready = firebaseConfig.missing.length === 0
  const test = async () => {
    setResult('testing')
    try {
      const { checkFirestoreConnection } =
        await import('./lib/firebase/firestore')
      await checkFirestoreConnection()
      setResult('success')
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String(error.code)
          : ''
      setResult(
        code === 'permission-denied' || code === 'unauthenticated'
          ? 'denied'
          : 'failed',
      )
    }
  }
  return (
    <div className="content">
      <div className="eyebrow">{t('workspace')}</div>
      <h1>{t('firebaseTitle')}</h1>
      <section className="firebase-card">
        <div className="firebase-heading">
          <span className="shortcut-icon blue">
            <Cloud size={22} />
          </span>
          <div>
            <h2>Cloud Firestore</h2>
            <p>{t('firebaseIntro')}</p>
          </div>
        </div>
        <p className="config-state">
          <Database size={16} />
          {t(ready ? 'configReady' : 'configMissing')}
        </p>
        {!ready && (
          <ul className="config-keys">
            {firebaseConfig.missing.map((key) => (
              <li key={key}>
                <code>{key}</code>
              </li>
            ))}
          </ul>
        )}
        <p>{t('firebaseSteps')}</p>
        <button
          className="primary-action"
          disabled={!ready || result === 'testing'}
          onClick={test}
        >
          {t(result === 'testing' ? 'testingConnection' : 'testConnection')}
        </button>
        {result !== 'idle' && result !== 'testing' && (
          <p
            role="status"
            className={
              result === 'success' ? 'connection-success' : 'form-error'
            }
          >
            {t(
              result === 'success'
                ? 'connectionSuccess'
                : result === 'denied'
                  ? 'connectionDenied'
                  : 'connectionFailed',
            )}
          </p>
        )}
      </section>
      <p className="local-notice">{t('localDataNote')}</p>
    </div>
  )
}
