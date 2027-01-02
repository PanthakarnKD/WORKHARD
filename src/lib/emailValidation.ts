export type EmailValidationCode =
  | 'OK'
  | 'EMPTY'
  | 'INVALID_FORMAT'
  | 'RESERVED_DOMAIN'
  | 'DISPOSABLE_DOMAIN'
  | 'TYPO_DOMAIN'

const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com',
  '10minutemail.net',
  '20minutemail.com',
  'burnermail.io',
  'dispostable.com',
  'dropmail.me',
  'emailondeck.com',
  'fakeinbox.com',
  'fakemail.net',
  'getairmail.com',
  'getnada.com',
  'guerrillamail.biz',
  'guerrillamail.com',
  'guerrillamail.de',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamailblock.com',
  'harakirimail.com',
  'inboxbear.com',
  'jetable.org',
  'mailcatch.com',
  'maildrop.cc',
  'mailinator.com',
  'mailinator.net',
  'mailnesia.com',
  'mintemail.com',
  'mohmal.com',
  'moakt.com',
  'mytemp.email',
  'nada.email',
  'sharklasers.com',
  'spam4.me',
  'spambox.us',
  'spamgourmet.com',
  'temp-mail.io',
  'temp-mail.org',
  'tempail.com',
  'tempmail.com',
  'tempmail.net',
  'tempmail.plus',
  'tempmailo.com',
  'throwawaymail.com',
  'tmpmail.net',
  'tmpmail.org',
  'trashmail.com',
  'trashmail.net',
  'trashmail.org',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
])

const RESERVED_DOMAINS = new Set([
  'example.com',
  'example.net',
  'example.org',
  'test.com',
  'test.net',
  'test.org',
  'invalid',
  'localhost',
  'local',
  'fake.com',
  'asdf.com',
  'qwer.com',
  'aaa.com',
  'abc.com',
  'xyz.xyz',
])

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gnail.com': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'yaho.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'iclud.com': 'icloud.com',
  'icloud.con': 'icloud.com',
}

export function validateInviteEmail(rawEmail: string): {
  ok: boolean
  code: EmailValidationCode
  normalized: string
  suggestion?: string
} {
  const normalized = rawEmail.trim().toLowerCase()
  if (!normalized) {
    return { ok: false, code: 'EMPTY', normalized }
  }
  if (normalized.length > 160) {
    return { ok: false, code: 'INVALID_FORMAT', normalized }
  }

  // Strict RFC-safe subset: no whitespace, no consecutive dots, valid TLD >= 2 letters
  const parts = normalized.split('@')
  if (parts.length !== 2) {
    return { ok: false, code: 'INVALID_FORMAT', normalized }
  }
  const [local, domain] = parts
  if (
    !local ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)
  ) {
    return { ok: false, code: 'INVALID_FORMAT', normalized }
  }
  if (
    !domain ||
    domain.length > 120 ||
    domain.startsWith('.') ||
    domain.endsWith('.') ||
    domain.includes('..') ||
    !domain.includes('.') ||
    !/^[a-z0-9.-]+$/.test(domain)
  ) {
    return { ok: false, code: 'INVALID_FORMAT', normalized }
  }

  const labels = domain.split('.')
  const tld = labels[labels.length - 1]
  if (
    !tld ||
    !/^[a-z]{2,24}$/.test(tld) ||
    labels.some((seg) => !seg || seg.startsWith('-') || seg.endsWith('-'))
  ) {
    return { ok: false, code: 'INVALID_FORMAT', normalized }
  }

  if (COMMON_DOMAIN_TYPOS[domain]) {
    return {
      ok: false,
      code: 'TYPO_DOMAIN',
      normalized,
      suggestion: `${local}@${COMMON_DOMAIN_TYPOS[domain]}`,
    }
  }

  if (
    RESERVED_DOMAINS.has(domain) ||
    tld === 'invalid' ||
    tld === 'local' ||
    tld === 'localhost' ||
    tld === 'test' ||
    tld === 'example'
  ) {
    return { ok: false, code: 'RESERVED_DOMAIN', normalized }
  }

  // Check exact match or subdomain match against disposable providers
  for (const blocked of DISPOSABLE_DOMAINS) {
    if (domain === blocked || domain.endsWith(`.${blocked}`)) {
      return { ok: false, code: 'DISPOSABLE_DOMAIN', normalized }
    }
  }

  return { ok: true, code: 'OK', normalized }
}
