import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Spinner } from './ui'

type Props = {
  icon: ReactNode
  title: string
  children: ReactNode
  confirmLabel: string
  busyLabel: string
  cancelLabel: string
  errorText: string
  onConfirm: () => Promise<void>
  onClose: () => void
}

/**
 * แผ่นถามยืนยันก่อนทำสิ่งที่ย้อนกลับไม่ได้ (มือถือ = แผ่นด้านล่าง, iPad/คอม = กลางจอ)
 * โฟกัสเริ่มที่ปุ่มยกเลิก กด Enter พลาดจะไม่ลบ · ทำไม่สำเร็จ แผ่นยังอยู่พร้อมข้อความ กดใหม่ได้
 */
export default function ConfirmSheet({
  icon, title, children, confirmLabel, busyLabel, cancelLabel, errorText, onConfirm, onClose,
}: Props) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [closing, setClosing] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  const close = () => {
    if (closing) return
    setClosing(true)
    setTimeout(onClose, 180)
  }
  const cancel = () => {
    if (!busy) close()
  }
  const cancelFn = useRef(cancel)
  useEffect(() => {
    cancelFn.current = cancel
  })

  useEffect(() => {
    const opener = document.activeElement
    cancelRef.current?.focus()
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && cancelFn.current()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  // Tab วนอยู่ในแผ่น ไม่หลุดไปปุ่มข้างหลัง
  const keepFocus = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const buttons = [...(panelRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])]
    const edge = e.shiftKey ? buttons[0] : buttons.at(-1)
    if (document.activeElement !== edge) return
    e.preventDefault()
    ;(e.shiftKey ? buttons.at(-1) : buttons[0])?.focus()
  }

  const confirm = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await onConfirm()
      close()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-30 flex items-end justify-center pad:items-center">
      <div aria-hidden="true" onClick={cancel} className={`absolute inset-0 bg-black/50 ${closing ? 'animate-fade-out' : 'animate-fade-in'}`} />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        onKeyDown={keepFocus}
        className={`${closing ? 'animate-sheet-down' : 'animate-sheet-up'} relative flex max-h-dvh w-full max-w-md flex-col gap-4 overflow-y-auto overscroll-contain rounded-t-[24px] bg-card px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pad:rounded-b-[24px]`}
      >
        <div className="flex items-center gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-danger-tint text-danger">{icon}</span>
          <h2 id="confirm-title" className="text-xl leading-snug font-bold">
            {title}
          </h2>
        </div>
        <div id="confirm-body" className="flex flex-col gap-3">
          {children}
        </div>
        {failed && (
          <p role="alert" className="rounded-xl border border-danger-line bg-danger-tint px-3.5 py-2.5 text-[15px] text-danger">
            {errorText}
          </p>
        )}
        <div className="flex gap-2.5">
          <button ref={cancelRef} type="button" onClick={cancel} disabled={busy} className="btn-option h-14 flex-1 rounded-2xl font-semibold disabled:opacity-50">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            aria-busy={busy}
            className="flex h-14 flex-1 items-center justify-center gap-2.5 rounded-2xl bg-danger font-semibold text-on-ink aria-busy:opacity-75"
          >
            {busy && <Spinner />}
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
