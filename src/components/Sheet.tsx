import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type Props = { label: string; onClose: () => void; children: (close: (after?: () => void) => void) => ReactNode }

/** แผ่นจากด้านล่าง (iPad/คอม = กลางจอ) · Esc หรือแตะข้างนอกเพื่อปิด · Tab วนอยู่ในแผ่น */
export default function Sheet({ label, onClose, children }: Props) {
  const [closing, setClosing] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const close = (after?: () => void) => {
    if (closing) return
    setClosing(true)
    setTimeout(() => {
      onClose()
      after?.()
    }, 180)
  }
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })

  useEffect(() => {
    const opener = document.activeElement
    panel.current?.focus({ preventScroll: true })
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role=alertdialog]') && closeRef.current()
    window.addEventListener('keydown', onKey)
    const scroll = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = scroll
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  const keepFocus = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const all = [...(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input') ?? [])]
    const edge = e.shiftKey ? all[0] : all.at(-1)
    if (document.activeElement !== edge && !(e.shiftKey && document.activeElement === panel.current)) return
    e.preventDefault()
    ;(e.shiftKey ? all.at(-1) : all[0])?.focus()
  }

  return createPortal(
    <div className="fixed inset-0 z-30 flex items-end justify-center pad:items-center">
      <div aria-hidden="true" onClick={() => close()} className={`absolute inset-0 bg-[#0f1522]/60 ${closing ? 'animate-fade-out' : 'animate-fade-in'}`} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={keepFocus}
        className={`${closing ? 'animate-sheet-down' : 'animate-sheet-up'} relative flex max-h-[calc(100dvh-1rem)] w-full max-w-[460px] flex-col gap-3.5 overflow-y-auto overscroll-contain rounded-t-[28px] bg-card px-[18px] pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none pad:rounded-b-[28px]`}
      >
        {children(close)}
      </div>
    </div>,
    document.body,
  )
}
