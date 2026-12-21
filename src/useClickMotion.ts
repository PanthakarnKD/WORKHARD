import { useCallback, type MouseEvent } from 'react'

export function useClickMotion() {
  return useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const target = (event.target as Element).closest(
      'button, a, [role="button"]',
    )
    if (!target || target.hasAttribute('disabled')) return
    const bounds = target.getBoundingClientRect()
    const spark = document.createElement('span')
    spark.className = 'click-spark'
    spark.setAttribute('aria-hidden', 'true')
    spark.style.left = `${event.detail ? event.clientX : bounds.left + bounds.width / 2}px`
    spark.style.top = `${event.detail ? event.clientY : bounds.top + bounds.height / 2}px`
    const colorSource = target.closest('.coral, .yellow, .green, .blue')
    if (colorSource)
      spark.style.setProperty(
        '--spark-color',
        getComputedStyle(colorSource).color,
      )
    document.body.appendChild(spark)
    spark.addEventListener('animationend', () => spark.remove(), { once: true })
    window.setTimeout(() => spark.remove(), 800)
  }, [])
}
