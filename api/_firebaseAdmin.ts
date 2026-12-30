import { createSign } from 'node:crypto'

export type ServiceAccountConfig = {
  project_id: string
  client_email: string
  private_key: string
}

let cachedToken: { token: string; expiresAt: number; cacheKey: string } | null = null

export function getServiceAccount(overrideJson?: string): ServiceAccountConfig {
  const raw = (
    overrideJson ||
    (typeof process !== 'undefined'
      ? process.env?.FIREBASE_SERVICE_ACCOUNT_JSON
      : undefined)
  )?.trim()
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
 * Generates an OAuth2 access token for Cloud Firestore & Identity Toolkit Admin REST APIs
 * using pure Node `crypto` (zero `firebase-admin` / `jwks-rsa` / `jose` conflicts on Workers).
 */
export async function getGoogleAccessToken(overrideJson?: string): Promise<{
  token: string
  projectId: string
}> {
  const sa = getServiceAccount(overrideJson)
  const cacheKey = `${sa.project_id}:${sa.client_email}`
  const now = Date.now()
  if (
    cachedToken &&
    cachedToken.cacheKey === cacheKey &&
    cachedToken.expiresAt > now + 60_000
  ) {
    return { token: cachedToken.token, projectId: sa.project_id }
  }

  const iat = Math.floor(now / 1000)
  const exp = iat + 3600
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claimSet = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope:
        'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit',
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
    cacheKey,
  }
  return { token: cachedToken.token, projectId: sa.project_id }
}
