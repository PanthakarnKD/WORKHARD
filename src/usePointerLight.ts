import { useEffect } from 'react'

const SPOTLIGHT_SELECTOR =
  '.office-card, .room-project-card.is-polished, .dashboard-stats > section, .ptask-stat-card, .room-hero-card'

/**
 * Lightweight zero-rerender ambient pointer spotlight hook.
 * Updates --mx / --my CSS custom properties inside rAF for silky 60fps depth sheen.
 */
export function usePointerLight() {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia?.('(pointer: coarse)').matches
    ) {
      return
    }
    let rafId = 0
    let lastEvent: PointerEvent | null = null

    const flush = () => {
      rafId = 0
      const e = lastEvent
      if (!e || !(e.target instanceof Element)) return
      const card = e.target.closest<HTMLElement>(SPOTLIGHT_SELECTOR)
      if (!card) return
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`)
      card.style.setProperty('--my', `${e.clientY - rect.top}px`)
    }

    const onMove = (e: PointerEvent) => {
      lastEvent = e
      if (!rafId) rafId = window.requestAnimationFrame(flush)
    }

    document.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      document.removeEventListener('pointermove', onMove)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])
}
