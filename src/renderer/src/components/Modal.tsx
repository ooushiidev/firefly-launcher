import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * A cosy pop-up over the page. Escape or clicking outside closes it, and keyboard focus
 * starts inside it and returns to where it was afterwards.
 */
export function Modal({
  title,
  onClose,
  children,
  wide = false,
  extraWide = false
}: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
  /** Even wider (e.g. for side-by-side mod tiles) */
  extraWide?: boolean
}): React.JSX.Element {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    // Start in the first text box if there is one, otherwise on the pop-up itself.
    const first = panel.current?.querySelector<HTMLElement>(
      'input[type="text"], input:not([type]), select'
    )
    ;(first ?? panel.current)?.focus()
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [onClose])

  // Rendered at the top of the page so it always sits above the sidebar and title bar.
  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panel}
        className={`modal${wide ? ' modal--wide' : ''}${extraWide ? ' modal--extra-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby="modal-title"
      >
        <div className="modal__head">
          <button
            type="button"
            className="modal__back"
            onClick={onClose}
            aria-label="Back"
            data-modal-back
          >
            ←
          </button>
          <h2 id="modal-title" className="modal__title">
            {title}
          </h2>
        </div>
        {children}
      </div>
    </div>,
    document.body
  )
}
