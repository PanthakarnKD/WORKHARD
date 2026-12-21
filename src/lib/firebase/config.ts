const keys = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const

export function firebaseConfiguration(env: Record<string, string | undefined>) {
  const missing = keys.filter((key) => !env[key]?.trim())
  const value = (key: (typeof keys)[number]) => env[key]?.trim() ?? ''
  return {
    missing,
    options: {
      apiKey: value('VITE_FIREBASE_API_KEY'),
      authDomain: value('VITE_FIREBASE_AUTH_DOMAIN'),
      projectId: value('VITE_FIREBASE_PROJECT_ID'),
      storageBucket: value('VITE_FIREBASE_STORAGE_BUCKET'),
      messagingSenderId: value('VITE_FIREBASE_MESSAGING_SENDER_ID'),
      appId: value('VITE_FIREBASE_APP_ID'),
    },
  }
}

export const firebaseConfig = firebaseConfiguration(import.meta.env)
