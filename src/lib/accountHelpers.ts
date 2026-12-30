export const ADMIN_UID = 'mgAKByjIySNJNdk6qfOJVuzDPpd2'
export const ONLINE_WINDOW_MS = 12 * 60 * 1000

export function isAdminUid(uid: string | null | undefined): boolean {
  return Boolean(uid && uid === ADMIN_UID)
}

export function isUserOnline(lastSeen: number, now = Date.now()): boolean {
  return lastSeen > 0 && now - lastSeen < ONLINE_WINDOW_MS
}

export function effectivePlan(
  record: { plan: 'member' | 'gold'; goldExpiresAt: number | null },
  now = Date.now(),
): 'member' | 'gold' {
  if (
    record.plan === 'gold' &&
    record.goldExpiresAt !== null &&
    record.goldExpiresAt > now
  ) {
    return 'gold'
  }
  return 'member'
}

export function formatRemainingGold(
  goldExpiresAt: number | null,
  locale: 'en' | 'th',
  now = Date.now(),
): string {
  if (!goldExpiresAt || goldExpiresAt <= now) {
    return locale === 'th' ? 'หมดอายุ / ไม่มี' : 'Expired / None'
  }
  const diffMs = goldExpiresAt - now
  const days = Math.floor(diffMs / 86_400_000)
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000)
  if (days >= 1) {
    return locale === 'th'
      ? `เหลือ ${days} วัน ${hours} ชม.`
      : `${days}d ${hours}h left`
  }
  const mins = Math.max(1, Math.floor((diffMs % 3_600_000) / 60_000))
  return locale === 'th'
    ? `เหลือ ${hours} ชม. ${mins} นาที`
    : `${hours}h ${mins}m left`
}
