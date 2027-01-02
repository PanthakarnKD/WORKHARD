// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { applyTheme, readStoredTheme } from './theme'

afterEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
  document.documentElement.classList.remove('dark')
})

describe('theme manager', () => {
  it('defaults to mint when storage is empty or invalid', () => {
    expect(readStoredTheme()).toBe('mint')
    localStorage.setItem('workhard-theme', 'unknown-theme')
    expect(readStoredTheme()).toBe('mint')
  })

  it('applies sakura and dark themes to documentElement and persists to localStorage', () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.appendChild(meta)

    applyTheme('sakura')
    expect(document.documentElement.dataset.theme).toBe('sakura')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(readStoredTheme()).toBe('sakura')
    expect(meta.content).toBe('#5A354A')

    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(readStoredTheme()).toBe('dark')
    expect(meta.content).toBe('#0E141B')

    meta.remove()
  })
})
