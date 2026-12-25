import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import type { VercelRequest } from '@vercel/node'

function ensureAdminApp() {
  if (getApps().length > 0) return getApps()[0]
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!raw) {
    throw new Error('MISSING_FIREBASE_SERVICE_ACCOUNT_JSON')
  }
  const parsed = JSON.parse(raw) as ServiceAccount
  return initializeApp({ credential: cert(parsed) })
}

export function getAdminFirestore() {
  ensureAdminApp()
  return getFirestore()
}

export async function verifyBearerUser(
  req: VercelRequest,
): Promise<{ uid: string; email: string } | null> {
  const header = req.headers.authorization || ''
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  if (!match) return null
  ensureAdminApp()
  try {
    const decoded = await getAuth().verifyIdToken(match[1])
    if (!decoded.uid || !decoded.email || !decoded.email_verified) {
      return null
    }
    return { uid: decoded.uid, email: decoded.email.trim().toLowerCase() }
  } catch {
    return null
  }
}
