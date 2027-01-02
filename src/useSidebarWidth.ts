import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'

const MIN = 72
const EXPANDED_MIN = 190
const DEFAULT_EXPANDED = 258
const MAX = 320

function isTabletViewport(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(min-width: 769px) and (max-width: 1023px)').matches
}

function readWidth() {
  if (isTabletViewport()) return MIN
  try {
    const value = Number(localStorage.getItem('workhard-sidebar-width'))
    if (value === MIN || (value >= EXPANDED_MIN && value <= MAX)) return value
  } catch {
    /* Storage is optional. */
  }
  return DEFAULT_EXPANDED
}

export function useSidebarWidth() {
  const [width, setWidth] = useState(readWidth)
  const userOverrodeRef = useRef(false)

  // Adaptive Navigation: auto-compact on Tablet (769–1024px), expand on Desktop (>=1025px)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mqTablet = window.matchMedia(
      '(min-width: 769px) and (max-width: 1023px)',
    )
    const mqDesktop = window.matchMedia('(min-width: 1024px)')

    const handleChange = () => {
      if (mqTablet.matches) {
        setWidth(MIN)
      } else if (mqDesktop.matches && !userOverrodeRef.current) {
        setWidth(DEFAULT_EXPANDED)
      }
    }

    mqTablet.addEventListener('change', handleChange)
    mqDesktop.addEventListener('change', handleChange)
    return () => {
      mqTablet.removeEventListener('change', handleChange)
      mqDesktop.removeEventListener('change', handleChange)
    }
  }, [])

  useEffect(() => {
    if (isTabletViewport()) return
    try {
      localStorage.setItem('workhard-sidebar-width', String(width))
    } catch {
      /* Storage is optional. */
    }
  }, [width])

  const resize = (value: number) => {
    userOverrodeRef.current = true
    setWidth(value < 150 ? MIN : Math.max(EXPANDED_MIN, Math.min(MAX, value)))
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const sidebar = event.currentTarget.parentElement
    if (sidebar) resize(event.clientX - sidebar.getBoundingClientRect().left)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault()
      userOverrodeRef.current = true
      if (
        event.key === 'Home' ||
        (event.key === 'ArrowLeft' && width <= EXPANDED_MIN)
      )
        setWidth(MIN)
      else if (event.key === 'End') setWidth(MAX)
      else if (event.key === 'ArrowRight' && width === MIN)
        setWidth(EXPANDED_MIN)
      else resize(width + (event.key === 'ArrowLeft' ? -20 : 20))
    }
  }

  return {
    width,
    collapsed: width === MIN,
    toggle: () => {
      userOverrodeRef.current = true
      setWidth(width === MIN ? DEFAULT_EXPANDED : MIN)
    },
    onPointerMove,
    onKeyDown,
    min: MIN,
    max: MAX,
  }
}
