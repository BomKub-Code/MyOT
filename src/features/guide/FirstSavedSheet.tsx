import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { DrawnCheck } from '../../components/ui'

type Props = { homeLabel: string; message: string; canBackfill: boolean; onClose: () => void }

/** หลังบันทึกครั้งแรก: บอกว่าสำเร็จ และไปไหนต่อได้ */
export default function FirstSavedSheet({ homeLabel, message, canBackfill, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center pad:items-center">
      <div aria-hidden="true" onClick={onClose} className="animate-fade-in absolute inset-0 bg-black/60" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-saved-title"
        tabIndex={-1}
        className="animate-sheet-up relative flex max-h-dvh w-full max-w-md flex-col gap-2 overflow-y-auto overscroll-contain rounded-t-[24px] pad:rounded-b-[24px] bg-card px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none"
      >
        <span className="flex size-13 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <DrawnCheck />
        </span>
        <h2 id="first-saved-title" className="mt-1.5 text-2xl leading-snug font-bold">
          บันทึกวันแรกแล้ว
        </h2>
        <p className="leading-relaxed text-ink-2">{message}</p>
        <div className="mt-3 flex flex-col gap-2.5">
          <Link to="/home" className="flex h-14 items-center justify-center rounded-2xl bg-act text-lg font-bold text-on-act">
            {homeLabel}
          </Link>
          {canBackfill && (
            <Link to="/calendar" className="btn-tap flex h-13 items-center justify-center rounded-2xl">
              ลง OT วันที่ผ่านมา
            </Link>
          )}
          <button type="button" onClick={onClose} className="btn-option h-12 rounded-2xl font-semibold">
            ปิด
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
