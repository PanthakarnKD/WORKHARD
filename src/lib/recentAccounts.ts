export type RecentAccount = {
  email: string
  displayName: string
  provider: 'google' | 'password'
  lastUsedAt: number
}

const STORAGE_KEY = 'workhard-recent-accounts-v1'
const MAX_ACCOUNTS = 3

export function loadRecentAccounts(): RecentAccount[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (item): item is RecentAccount =>
          Boolean(item) &&
          typeof item.email === 'string' &&
          item.email.includes('@') &&
          typeof item.displayName === 'string' &&
          (item.provider === 'google' || item.provider === 'password'),
      )
      .slice(0, MAX_ACCOUNTS)
  } catch {
    return []
  }
}

export function saveRecentAccount(account: Omit<RecentAccount, 'lastUsedAt'>) {
  if (typeof window === 'undefined') return
  const cleanEmail = account.email.trim().toLowerCase()
  if (!cleanEmail || !cleanEmail.includes('@')) return
  const existing = loadRecentAccounts().filter(
    (item) => item.email.toLowerCase() !== cleanEmail,
  )
  const next: RecentAccount[] = [
    {
      email: cleanEmail,
      displayName: (account.displayName || cleanEmail.split('@')[0]).slice(
        0,
        40,
      ),
      provider: account.provider,
      lastUsedAt: Date.now(),
    },
    ...existing,
  ].slice(0, MAX_ACCOUNTS)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore storage quota errors
  }
}

export function removeRecentAccount(email: string): RecentAccount[] {
  if (typeof window === 'undefined') return []
  const target = email.trim().toLowerCase()
  const next = loadRecentAccounts().filter(
    (item) => item.email.toLowerCase() !== target,
  )
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
  return next
}
