import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import body from '../../assets/logo.webp'
import { titleFor, type Level } from '../../domain/level'
import { usePlace } from '../../lib/usePlace'

/** เต็มจอตอนได้ฉายาใหม่ (ทุก 10 Level) */
export default function NewTitle({ level: l, onClose }: { level: Level; onClose: () => void }) {
  const [place] = usePlace()
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-title"
      tabIndex={-1}
      className="animate-fade-in fixed inset-0 z-40 overflow-y-auto bg-[#1F2A40] text-white outline-none"
    >
      <div className="mx-auto flex min-h-full max-w-md flex-col px-5 pt-6 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
        <div className="animate-rise-far flex flex-1 flex-col items-center justify-center py-6 text-center">
          <span className="size-64 overflow-hidden rounded-full border-8 border-act bg-[#C9D1E0]">
            <img src={body} alt="" className="size-full object-contain mix-blend-multiply" />
          </span>
          <p className="mt-6 text-[#C9D1E0]">Lv.{l.level} คุณได้ฉายาใหม่</p>
          <h2 id="new-title" className="text-[42px] leading-tight font-bold">
            {titleFor(l.name, place)}
          </h2>
          <p className="mt-2 text-xl text-[#C9D1E0]">“{l.caption}”</p>
          {l.nextTitle && (
            <p className="mt-5 text-[15px]">
              ถัดไป “{titleFor(l.nextTitle.name, place)}” ที่ Lv.{l.nextTitle.from}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2.5">
          <Link to="/level" onClick={onClose} className="flex h-15 items-center justify-center rounded-[18px] bg-act text-lg font-bold text-on-act">
            ดูเส้นทางของฉัน
          </Link>
          <button type="button" onClick={onClose} className="h-14 rounded-[18px] border-[1.5px] border-[#8590A8] font-semibold">
            ปิด
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
