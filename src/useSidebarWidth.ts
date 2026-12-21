import {
  useEffect,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'

const MIN = 72
const EXPANDED_MIN = 190
const MAX = 320

function readWidth() {
  try {
    const value = Number(localStorage.getItem('workhard-sidebar-width'))
    if (value === MIN || (value >= EXPANDED_MIN && value <= MAX)) return value
  } catch {
    /* Storage is optional. */
  }
  return 258
}

export function useSidebarWidth() {
  const [width, setWidth] = useState(readWidth)
  useEffect(() => {
    try {
      localStorage.setItem('workhard-sidebar-width', String(width))
    } catch {
      /* Storage is optional. */
    }
  }, [width])
  const resize = (value: number) =>
    setWidth(value < 150 ? MIN : Math.max(EXPANDED_MIN, Math.min(MAX, value)))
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
    toggle: () => setWidth(width === MIN ? 258 : MIN),
    onPointerMove,
    onKeyDown,
    min: MIN,
    max: MAX,
  }
}
