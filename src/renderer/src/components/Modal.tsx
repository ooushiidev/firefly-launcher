import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode
} from 'react'
import { createPortal } from 'react-dom'

/** How long the pop-up takes to fade away (matches .modal-backdrop--closing in app.css). */
const CLOSE_MS = 160

const ModalClose = createContext<(() => void) | null>(null)

/** A button inside a pop-up (Cancel, Close…) that closes it with the same gentle fade as Escape. */
export function ModalCloseButton({
  className = 'soft-button',
  children
}: {
  className?: string
  children: ReactNode
}): React.JSX.Element {
  const close = useContext(ModalClose)
  return (
    <button type="button" className={className} onClick={() => close?.()}>
      {children}
    </button>
  )
}

/**
 * A cosy pop-up over the page. Escape or clicking outside closes it, and keyboard focus
 * starts inside it and returns to where it was afterwards. It fades in and out.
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
  const [closing, setClosing] = useState(false)
  const latestOnClose = useRef(onClose)
  latestOnClose.current = onClose

  const closingRef = useRef(false)
  const close = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    setClosing(true)
    window.setTimeout(() => latestOnClose.current(), CLOSE_MS)
  }, [])

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    // Start in the first text box if there is one, otherwise on the pop-up itself.
    const first = panel.current?.querySelector<HTMLElement>(
      'input[type="text"], input:not([type]), select'
    )
    ;(first ?? panel.current)?.focus()
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [close])

  // Rendered at the top of the page so it always sits above the sidebar and title bar.
  return createPortal(
    <ModalClose.Provider value={close}>
      <div
        className={`modal-backdrop${closing ? ' modal-backdrop--closing' : ''}`}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) close()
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
              onClick={close}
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
      </div>
    </ModalClose.Provider>,
    document.body
  )
}

/** True while any pop-up is open (shortcuts stay quiet then). */
export const isModalOpen = (): boolean => !!document.querySelector('.modal-backdrop')
