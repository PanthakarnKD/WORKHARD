import { describe, expect, it } from 'vitest'
import {
  assertSafeId,
  isSafeHttpsUrl,
  isValidAttachment,
  isValidProfileImage,
} from './validation'

describe('validation helpers', () => {
  it('allows only https URLs', () => {
    expect(isSafeHttpsUrl('https://firebasestorage.googleapis.com/a')).toBe(
      true,
    )
    expect(isSafeHttpsUrl('http://example.com')).toBe(false)
    expect(isSafeHttpsUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBe(
      false,
    )
  })

  it('rejects path traversal in IDs', () => {
    expect(assertSafeId('WH-0123456789ABCDEF')).toBe('WH-0123456789ABCDEF')
    expect(() => assertSafeId('../other')).toThrow('INVALID_ID')
    expect(() => assertSafeId('a/b')).toThrow('INVALID_ID')
    expect(() => assertSafeId('')).toThrow('INVALID_ID')
  })

  it('validates profile images strictly', () => {
    expect(
      isValidProfileImage(new File(['ok'], 'a.png', { type: 'image/png' })),
    ).toBe(true)
    expect(
      isValidProfileImage(new File(['ok'], 'a.svg', { type: 'image/svg+xml' })),
    ).toBe(false)
    expect(isValidProfileImage(new File([], 'empty.png', { type: 'image/png' }))).toBe(
      false,
    )
  })

  it('blocks dangerous attachment types and extensions', () => {
    expect(
      isValidAttachment(
        new File(['hello'], 'report.pdf', { type: 'application/pdf' }),
      ),
    ).toBe(true)
    expect(
      isValidAttachment(new File(['<svg/>'], 'x.svg', { type: 'image/svg+xml' })),
    ).toBe(false)
    expect(
      isValidAttachment(new File(['<script/>'], 'x.html', { type: 'text/plain' })),
    ).toBe(false)
    expect(
      isValidAttachment(new File(['echo'], 'run.bat', { type: 'text/plain' })),
    ).toBe(false)
  })
})
