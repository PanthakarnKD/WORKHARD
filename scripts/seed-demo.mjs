import { initializeApp, deleteApp } from 'firebase/app'
import {
  collection,
  doc,
  getFirestore,
  terminate,
  writeBatch,
} from 'firebase/firestore'

const env = process.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}
if (Object.values(config).some((value) => !value?.trim())) {
  console.error('Firebase configuration is incomplete. Check .env.local.')
  process.exit(1)
}
const app = initializeApp(config)
const db = getFirestore(app)
let timer
try {
  const run = doc(collection(db, 'workhard_demo_sets'))
  const batch = writeBatch(db)
  const now = new Date()
  batch.set(run, { createdAt: now.toISOString(), kind: 'synthetic-demo' })
  const samples = [
    ['Mochi', 'member', 30],
    ['Pudding', 'gold', 90],
    ['Bamboo', 'member', 14],
    ['Maple', 'gold', 180],
    ['Tofu', 'member', 7],
  ]
  samples.forEach(([nickname, plan, days], index) => {
    const expiresAt = new Date(
      now.getTime() + Number(days) * 86400000,
    ).toISOString()
    batch.set(doc(run, 'members', `sample-${index + 1}`), {
      nickname,
      plan,
      expiresAt,
      synthetic: true,
    })
  })
  await Promise.race([
    batch.commit(),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), 25000)
    }),
  ])
  console.log(
    `Created synthetic demo set ${run.id} with ${samples.length} members.`,
  )
} catch (error) {
  console.error(
    'Demo seed failed:',
    error?.code ??
      (error?.message === 'timeout' ? 'timeout' : 'request-failed'),
  )
  process.exitCode = 1
} finally {
  clearTimeout(timer)
  await terminate(db)
  await deleteApp(app)
}
