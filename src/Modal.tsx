import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useLocale } from './locale'

// Global stack so Escape only closes the topmost modal and body scroll locks cleanly
const modalStack: symbol[] = []
let savedBodyOverflow: string | null = null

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
    const id = Symbol('modal')
    modalStack.push(id)
    if (modalStack.length === 1) {
      savedBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    const previous = document.activeElement as HTMLElement | null
    const dialog = ref.current
    const focusable = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])',
        ) ?? [],
      ).filter((el) => el.offsetParent !== null || el === document.activeElement)
    const inputs = dialog?.querySelector<HTMLElement>(
      'input:not([disabled]), textarea:not([disabled]), select:not([disabled])',
    )
    ;(inputs ?? focusable()[0])?.focus({ preventScroll: true })
    const handleKey = (event: KeyboardEvent) => {
      // Only the topmost modal handles Escape and Tab trapping
      if (modalStack[modalStack.length - 1] !== id) return
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
        return
      }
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
      const idx = modalStack.lastIndexOf(id)
      if (idx >= 0) modalStack.splice(idx, 1)
      if (modalStack.length === 0) {
        document.body.style.overflow = savedBodyOverflow ?? ''
        savedBodyOverflow = null
      }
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
              type="button"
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
