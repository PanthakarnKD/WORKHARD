import { getWorkhardAuth } from './firebase/auth'

async function getBearerToken(): Promise<string | null> {
  try {
    const auth = getWorkhardAuth()
    const current = auth.currentUser
    if (!current) return null
    return await current.getIdToken()
  } catch {
    return null
  }
}

export async function postAuthedApi<T>(
  path: string,
  body: Record<string, unknown>,
): Promise<
  | { ok: true; data: T }
  | { ok: false; status: number; code?: string; networkUnavailable?: boolean }
> {
  const token = await getBearerToken()
  if (!token) return { ok: false, status: 401, networkUnavailable: true }
  try {
    const resp = await fetch(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    })
    const parsed = (await resp.json().catch(() => ({}))) as Record<
      string,
      unknown
    >
    if (!resp.ok) {
      return {
        ok: false,
        status: resp.status,
        code: typeof parsed.code === 'string' ? parsed.code : undefined,
        networkUnavailable: resp.status === 404 || resp.status === 503,
      }
    }
    return { ok: true, data: parsed as T }
  } catch {
    return { ok: false, status: 0, networkUnavailable: true }
  }
}

export async function createRoomViaServer(input: {
  roomId: string
  name: string
  description: string
  tier: 'office' | 'premium'
  nickname: string
  scene: Record<string, unknown>
}) {
  return postAuthedApi<{ ok: true; roomId: string }>('/api/rooms/create', input)
}

export async function upgradeRoomViaServer(roomId: string) {
  return postAuthedApi<{ ok: true }>('/api/rooms/upgrade', { roomId })
}

export async function createRoomProjectViaServer(
  roomId: string,
  project: Record<string, unknown>,
) {
  return postAuthedApi<{ ok: true; projectId: string }>(
    '/api/rooms/project-create',
    { roomId, project },
  )
}

export async function verifyInviteEmailViaServer(email: string) {
  return postAuthedApi<{ ok: true; normalized: string }>(
    '/api/rooms/invite-check',
    { email },
  )
}

export async function claimProjectRewardViaServer() {
  return postAuthedApi<{
    ok: true
    awarded: number
    goldCoins: number
    remainingToday: number
  }>('/api/project-reward', {})
}
