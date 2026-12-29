import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useLocale } from './locale'

export default function Modal({
  title,
  onClose,
  wide = false,
  hideClose = false,
  closing = false,
  headerActions,
  children,
}: {
  title: string
  onClose: () => void
  wide?: boolean
  hideClose?: boolean
  closing?: boolean
  headerActions?: ReactNode
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const { t } = useLocale()
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const dialog = ref.current
    const focusable = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'input, textarea, button, [tabindex="0"]',
        ) ?? [],
      )
    const inputs = dialog?.querySelector<HTMLElement>('input, textarea')
    ;(inputs ?? focusable()[0])?.focus({ preventScroll: true })
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) return
      if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault()
        items[items.length - 1].focus()
      } else if (
        !event.shiftKey &&
        document.activeElement === items[items.length - 1]
      ) {
        event.preventDefault()
        items[0].focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      previous?.focus({ preventScroll: true })
    }
  }, [])
  return createPortal(
    <div
      className={`modal-overlay ${closing ? 'is-closing' : ''}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className={`modal-card ${wide ? 'modal-card-wide' : ''} ${closing ? 'is-closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={ref}
      >
        <div className="modal-heading">
          <h2>{title}</h2>
          {headerActions && (
            <div className="modal-header-actions">{headerActions}</div>
          )}
          {!hideClose && (
            <button
              className="icon-button"
              onClick={onClose}
              aria-label={t('cancel')}
            >
              <X size={18} />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
