import { createSign } from 'node:crypto'
import type { VercelRequest } from '@vercel/node'

export type ServiceAccountConfig = {
  project_id: string
  client_email: string
  private_key: string
}

let cachedToken: { token: string; expiresAt: number } | null = null

export function getServiceAccount(): ServiceAccountConfig {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()
  if (!raw) {
    throw new Error('MISSING_FIREBASE_SERVICE_ACCOUNT_JSON')
  }
  const parsed = JSON.parse(raw) as Partial<ServiceAccountConfig>
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
    throw new Error('INVALID_FIREBASE_SERVICE_ACCOUNT_JSON')
  }
  return {
    project_id: parsed.project_id,
    client_email: parsed.client_email,
    private_key: parsed.private_key.replace(/\\n/g, '\n'),
  }
}

function base64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

/**
 * Generates an OAuth2 access token for Cloud Firestore REST API using pure Node `crypto`
 * (zero `firebase-admin` / `jwks-rsa` / `jose` ESM conflicts on Vercel Node 26).
 */
export async function getGoogleAccessToken(): Promise<{
  token: string
  projectId: string
}> {
  const sa = getServiceAccount()
  const now = Date.now()
  if (cachedToken && cachedToken.expiresAt > now + 60_000) {
    return { token: cachedToken.token, projectId: sa.project_id }
  }

  const iat = Math.floor(now / 1000)
  const exp = iat + 3600
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claimSet = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat,
      exp,
    }),
  )
  const unsigned = `${header}.${claimSet}`
  const signer = createSign('RSA-SHA256')
  signer.update(unsigned)
  signer.end()
  const signature = base64Url(signer.sign(sa.private_key))
  const assertion = `${unsigned}.${signature}`

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '')
    throw new Error(`Google OAuth token exchange failed (${resp.status}): ${errText}`)
  }

  const json = (await resp.json()) as { access_token?: string; expires_in?: number }
  if (!json.access_token) {
    throw new Error('Google OAuth token response missing access_token')
  }

  cachedToken = {
    token: json.access_token,
    expiresAt: now + (json.expires_in ?? 3500) * 1000,
  }
  return { token: cachedToken.token, projectId: sa.project_id }
}

/**
 * Verifies a Firebase Auth ID token via Google's official Identity Toolkit API.
 */
export async function verifyBearerUser(
  req: VercelRequest,
): Promise<{ uid: string; email: string } | null> {
  const header = req.headers.authorization || ''
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  if (!match) return null

  const apiKey = process.env.VITE_FIREBASE_API_KEY?.trim()
  if (!apiKey) return null

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: match[1] }),
      },
    )
    if (!resp.ok) return null
    const data = (await resp.json()) as {
      users?: Array<{
        localId?: string
        email?: string
        emailVerified?: boolean
        disabled?: boolean
      }>
    }
    const u = data.users?.[0]
    if (!u?.localId || !u.email || !u.emailVerified || u.disabled) {
      return null
    }
    return { uid: u.localId, email: u.email.trim().toLowerCase() }
  } catch {
    return null
  }
}
