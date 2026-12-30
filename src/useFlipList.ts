import { useLayoutEffect, useRef } from 'react'

/**
 * Zero-dependency FLIP list reorder animator.
 * Honors `prefers-reduced-motion: reduce`, cleans up rAF/timeouts on unmount,
 * and silences entrance animations once reordered to prevent post-slide flashing.
 */
export function useFlipList<T extends HTMLElement>(
  orderKey: string,
  durationMs = 1000,
) {
  const containerRef = useRef<T | null>(null)
  const prevTopsRef = useRef<Map<string, number>>(new Map())
  const prevOrderRef = useRef<string>(orderKey)
  const cleanupRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (cleanupRef.current !== null) {
      window.clearTimeout(cleanupRef.current)
      cleanupRef.current = null
    }

    const children = Array.from(
      container.querySelectorAll<HTMLElement>(':scope > [data-flip-id]'),
    )

    for (const el of children) {
      el.style.removeProperty('transition')
      el.style.removeProperty('transform')
    }

    const nextTops = new Map<string, number>()
    for (const el of children) {
      const id = el.dataset.flipId
      if (!id) continue
      nextTops.set(id, el.getBoundingClientRect().top)
    }

    const orderChanged = prevOrderRef.current !== orderKey
    prevOrderRef.current = orderKey

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (
      orderChanged &&
      !prefersReduced &&
      prevTopsRef.current.size > 0 &&
      import.meta.env.MODE !== 'test'
    ) {
      const moved: Array<{ el: HTMLElement; dy: number }> = []
      for (const el of children) {
        const id = el.dataset.flipId
        if (!id) continue
        const prevTop = prevTopsRef.current.get(id)
        const nextTop = nextTops.get(id)
        if (prevTop === undefined || nextTop === undefined) continue
        const dy = prevTop - nextTop
        if (Math.abs(dy) > 1) {
          moved.push({ el, dy })
        }
      }

      if (moved.length > 0) {
        container.setAttribute('data-flip-active', '1')

        for (const { el, dy } of moved) {
          el.setAttribute('data-flip-moving', '1')
          el.style.setProperty('transition', 'none', 'important')
          el.style.transform = `translate3d(0, ${dy}px, 0)`
          el.style.willChange = 'transform'
          if (dy > 0) {
            el.style.position = 'relative'
            el.style.zIndex = '6'
          }
        }

        void container.offsetHeight

        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null
          for (const { el } of moved) {
            el.style.setProperty(
              'transition',
              `transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              'important',
            )
            el.style.transform = 'translate3d(0, 0, 0)'
          }
        })

        cleanupRef.current = window.setTimeout(() => {
          cleanupRef.current = null
          for (const { el } of moved) {
            el.removeAttribute('data-flip-moving')
            el.style.removeProperty('transition')
            el.style.removeProperty('transform')
            el.style.removeProperty('will-change')
            el.style.removeProperty('position')
            el.style.removeProperty('z-index')
          }
        }, durationMs + 80)

        prevTopsRef.current = nextTops
        return () => {
          if (rafRef.current !== null) {
            window.cancelAnimationFrame(rafRef.current)
            rafRef.current = null
          }
          if (cleanupRef.current !== null) {
            window.clearTimeout(cleanupRef.current)
            cleanupRef.current = null
          }
        }
      }
    }

    prevTopsRef.current = nextTops
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      if (cleanupRef.current !== null) {
        window.clearTimeout(cleanupRef.current)
        cleanupRef.current = null
      }
    }
  }, [orderKey, durationMs])

  return containerRef
}
