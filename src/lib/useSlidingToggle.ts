import { useEffect, useRef } from 'react'

/**
 * Measures the active item inside a `.sliding-toggle` container and updates
 * CSS custom properties (`--toggle-x`, `--toggle-y`, `--toggle-w`, `--toggle-h`)
 * so the pill indicator glides smoothly across selections.
 */
export function useSlidingToggle<T extends HTMLElement = HTMLDivElement>(
  activeKey: string | number | boolean,
) {
  const containerRef = useRef<T>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const sync = () => {
      const active = el.querySelector<HTMLElement>(
        '[aria-selected="true"], [aria-pressed="true"], .is-active, .active',
      )
      if (!active || active.offsetWidth === 0 || active.offsetHeight === 0) {
        el.removeAttribute('data-toggle-ready')
        el.style.setProperty('--toggle-ready', '0')
        return
      }
      el.style.setProperty('--toggle-x', `${active.offsetLeft}px`)
      el.style.setProperty('--toggle-y', `${active.offsetTop}px`)
      el.style.setProperty('--toggle-w', `${active.offsetWidth}px`)
      el.style.setProperty('--toggle-h', `${active.offsetHeight}px`)
      el.style.setProperty('--toggle-ready', '1')
      el.setAttribute('data-toggle-ready', '1')
    }

    const raf = window.requestAnimationFrame(sync)
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(sync)
      ro.observe(el)
    }
    window.addEventListener('resize', sync)

    return () => {
      window.cancelAnimationFrame(raf)
      ro?.disconnect()
      window.removeEventListener('resize', sync)
    }
  }, [activeKey])

  return containerRef
}
