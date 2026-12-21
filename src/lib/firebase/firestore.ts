import { getApps, initializeApp } from 'firebase/app'
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore'
import { firebaseConfig } from './config'

export function getWorkhardFirestore() {
  if (firebaseConfig.missing.length) throw new Error('firebase/not-configured')
  const app =
    getApps().find((existing) => existing.name === 'workhard') ??
    initializeApp(firebaseConfig.options, 'workhard')
  return getFirestore(app)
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
