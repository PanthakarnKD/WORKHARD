import { describe, expect, it } from 'vitest'
import { firebaseConfiguration } from './config'

describe('Firebase configuration', () => {
  it('lists missing values without initializing Firebase', () => {
    const config = firebaseConfiguration({
      VITE_FIREBASE_PROJECT_ID: ' example-project ',
    })
    expect(config.options.projectId).toBe('example-project')
    expect(config.missing).toContain('VITE_FIREBASE_API_KEY')
    expect(config.missing).not.toContain('VITE_FIREBASE_PROJECT_ID')
  })

  it('accepts a complete web configuration', () => {
    const config = firebaseConfiguration({
      VITE_FIREBASE_API_KEY: 'example',
      VITE_FIREBASE_AUTH_DOMAIN: 'example',
      VITE_FIREBASE_PROJECT_ID: 'example',
      VITE_FIREBASE_STORAGE_BUCKET: 'example',
      VITE_FIREBASE_MESSAGING_SENDER_ID: 'example',
      VITE_FIREBASE_APP_ID: 'example',
    })
    expect(config.missing).toEqual([])
  })
})
