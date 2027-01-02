import { describe, expect, it } from 'vitest'
import { validateInviteEmail } from './emailValidation'

describe('validateInviteEmail', () => {
  it('accepts valid real-world emails', () => {
    expect(validateInviteEmail('Alice.Smith@gmail.com')).toEqual({
      ok: true,
      code: 'OK',
      normalized: 'alice.smith@gmail.com',
    })
    expect(validateInviteEmail('team@pasework.co.th').ok).toBe(true)
  })

  it('rejects malformed emails', () => {
    expect(validateInviteEmail('not-an-email').code).toBe('INVALID_FORMAT')
    expect(validateInviteEmail('a..b@gmail.com').code).toBe('INVALID_FORMAT')
    expect(validateInviteEmail('user@domain').code).toBe('INVALID_FORMAT')
    expect(validateInviteEmail('user@domain.123').code).toBe('INVALID_FORMAT')
  })

  it('rejects disposable and temporary email domains', () => {
    expect(validateInviteEmail('spammer@mailinator.com').code).toBe(
      'DISPOSABLE_DOMAIN',
    )
    expect(validateInviteEmail('bot@sub.yopmail.com').code).toBe(
      'DISPOSABLE_DOMAIN',
    )
    expect(validateInviteEmail('x@10minutemail.com').code).toBe(
      'DISPOSABLE_DOMAIN',
    )
  })

  it('rejects reserved/fake domains and catches common domain typos', () => {
    expect(validateInviteEmail('test@example.com').code).toBe('RESERVED_DOMAIN')
    expect(validateInviteEmail('fake@test.com').code).toBe('RESERVED_DOMAIN')
    const typo = validateInviteEmail('somchai@gmial.com')
    expect(typo.ok).toBe(false)
    expect(typo.code).toBe('TYPO_DOMAIN')
    expect(typo.suggestion).toBe('somchai@gmail.com')
  })
})
