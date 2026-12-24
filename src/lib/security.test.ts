import { describe, expect, it, beforeEach } from 'vitest'
import {
  checkActionRateLimit,
  resetRateLimits,
  sanitizeEmailInput,
  sanitizePlainText,
} from './security'

describe('security anti-spam rate limiter & sanitizer', () => {
  beforeEach(() => {
    resetRateLimits()
  })

  it('blocks excessive requests within sliding window and resets after window passes', () => {
    const t0 = 100_000
    expect(checkActionRateLimit('invite', 3, 60_000, t0).allowed).toBe(true)
    expect(checkActionRateLimit('invite', 3, 60_000, t0 + 1000).allowed).toBe(true)
    expect(checkActionRateLimit('invite', 3, 60_000, t0 + 2000).allowed).toBe(true)

    const blocked = checkActionRateLimit('invite', 3, 60_000, t0 + 3000)
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterSec).toBeGreaterThan(0)

    // After 60s window expires, requests are allowed again
    expect(checkActionRateLimit('invite', 3, 60_000, t0 + 61_000).allowed).toBe(
      true,
    )
  })

  it('strips control characters, zero-width spoofing chars, and enforces max length', () => {
    const dirty = '  Hello\u0000\u200BWorld\uFEFF!  '
    expect(sanitizePlainText(dirty, 50)).toBe('HelloWorld!')
    expect(sanitizePlainText('abcdef', 3)).toBe('abc')
    expect(sanitizeEmailInput('  USER@Example.COM\u200B ')).toBe(
      'user@example.com',
    )
  })
})
