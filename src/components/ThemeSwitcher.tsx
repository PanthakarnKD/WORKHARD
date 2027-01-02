import { useEffect, useRef, useState } from 'react'
import { Check, Flower2, Moon, Palette } from 'lucide-react'
import { useLocale } from '../locale'
import {
  applyTheme,
  readStoredTheme,
  THEME_META,
  THEME_ORDER,
  type AppTheme,
} from '../lib/theme'

export default function ThemeSwitcher() {
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const [theme, setTheme] = useState<AppTheme>(readStoredTheme)
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const closeTimerRef = useRef<number | null>(null)

  const closeMenu = () => {
    if (!open || closing) return
    setClosing(true)
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
    }
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false)
      setClosing(false)
      closeTimerRef.current = null
    }, 160)
  }

  const toggleMenu = () => {
    if (open && !closing) {
      closeMenu()
    } else {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
        closeTimerRef.current = null
      }
      setClosing(false)
      setOpen(true)
    }
  }

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!open || closing) return
    const triggerClose = () => {
      setClosing(true)
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
      closeTimerRef.current = window.setTimeout(() => {
        setOpen(false)
        setClosing(false)
        closeTimerRef.current = null
      }, 160)
    }
    const onDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        triggerClose()
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') triggerClose()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, closing])

  const handleSelect = (next: AppTheme) => {
    setTheme(next)
    applyTheme(next)
    closeMenu()
  }

  const TriggerIcon =
    theme === 'sakura' ? Flower2 : theme === 'dark' ? Moon : Palette

  return (
    <div className="topbar-theme-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`icon-button topbar-theme-btn ${open && !closing ? 'is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open && !closing}
        aria-label={l('เปลี่ยนธีมสี', 'Switch theme')}
        title={l('เปลี่ยนธีมสี', 'Switch theme')}
        onClick={toggleMenu}
      >
        <TriggerIcon size={18} aria-hidden="true" />
      </button>

      {open && (
        <div
          className={`topbar-theme-popover ${closing ? 'is-closing' : ''}`}
          role="menu"
          aria-label={l('เลือกธีมสี', 'Choose theme')}
        >
          <div className="topbar-theme-head">
            <span>{l('ธีมสีของระบบ', 'Appearance')}</span>
          </div>
          <div className="topbar-theme-list">
            {THEME_ORDER.map((id) => {
              const meta = THEME_META[id]
              const active = theme === id
              return (
                <button
                  key={id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  className={`theme-option-btn ${active ? 'is-active' : ''}`}
                  onClick={() => handleSelect(id)}
                >
                  <span className="theme-swatches" aria-hidden="true">
                    {meta.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="theme-swatch-dot"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  <span className="theme-option-copy">
                    <strong>{locale === 'th' ? meta.labelTh : meta.labelEn}</strong>
                    <small>{locale === 'th' ? meta.descTh : meta.descEn}</small>
                  </span>
                  {active && (
                    <span className="theme-option-check" aria-hidden="true">
                      <Check size={13} strokeWidth={2.6} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
