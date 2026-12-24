import { getApps, initializeApp } from 'firebase/app'
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'
import { firebaseConfig } from './config'
import { initAppCheckIfConfigured } from './appCheck'

let cachedDb: Firestore | null = null

export function getWorkhardFirestore(): Firestore {
  if (firebaseConfig.missing.length) throw new Error('firebase/not-configured')
  if (cachedDb) return cachedDb
  const app =
    getApps().find((existing) => existing.name === 'workhard') ??
    initializeApp(firebaseConfig.options, 'workhard')
  initAppCheckIfConfigured(app)
  try {
    cachedDb = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    })
  } catch {
    // Already initialized (HMR) or environment without IndexedDB (e.g., jsdom tests).
    cachedDb = getFirestore(app)
  }
  return cachedDb
}

export async function checkFirestoreConnection() {
  const db = getWorkhardFirestore()
  let timeout: ReturnType<typeof setTimeout> | undefined
  try {
    const snapshot = await Promise.race([
      getDocFromServer(doc(db, 'workhard_meta', 'connection')),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error('firebase/timeout')), 15000)
      }),
    ])
    return { documentExists: snapshot.exists() }
  } finally {
    if (timeout) clearTimeout(timeout)
  }
}
