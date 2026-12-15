import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import body from '../../assets/logo.webp'
import type { Level } from '../../domain/level'
import { LevelBadge } from './LevelRing'

const BITS = [
  [10, 18, 24, 0], [22, 11, -18, 2], [36, 16, 40, 1], [60, 11, 12, 3], [77, 15, -32, 0], [87, 23, 18, 2],
  [12, 30, -40, 3], [5, 40, 10, 1], [91, 35, -24, 1], [84, 46, 36, 0], [14, 48, -12, 2],
]
const BIT_COLORS = ['bg-sage-600', 'bg-rate-15', 'bg-rate-2', 'bg-rate-3']

/** เต็มจอ ฉลองตอนได้ชื่อใหม่ (ทุก 10 Level) */
export default function NewTitle({ level: l, onClose }: { level: Level; onClose: () => void }) {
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
      className="animate-fade-in fixed inset-0 z-40 overflow-y-auto bg-paper outline-none"
    >
      <div className="relative mx-auto flex min-h-full max-w-md flex-col px-4 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {BITS.map(([x, y, turn, c], i) => (
          <span key={i} aria-hidden="true" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 40}ms` }} className="animate-drop-in absolute">
            <span style={{ transform: `rotate(${turn}deg)` }} className={`block h-4 w-2.5 rounded-[3px] ${BIT_COLORS[c]}`} />
          </span>
        ))}
        <div className="animate-rise-far relative flex flex-1 flex-col items-center justify-center py-6 text-center">
          <img src={body} alt="" style={{ borderColor: l.color }} className="size-52 rounded-full border-[10px] bg-white" />
          <LevelBadge level={l.level} color={l.color} className="relative -mt-5 rounded-full border-[5px] border-paper px-5 text-2xl leading-9" />
          <p className="mt-4 text-[17px] text-ink-2">คุณได้ชื่อใหม่</p>
          <h2 id="new-title" className="text-[42px] leading-tight font-bold">
            {l.name}
          </h2>
          <p className="mt-2 text-[17px] leading-relaxed text-ink-2">
            ลงครบ {l.days.toLocaleString('en-US')} วันทำงานแล้ว เก่งมาก
            {l.nextTitle && (
              <>
                <br />
                ชื่อถัดไป “{l.nextTitle.name}” ที่ Lv.{l.nextTitle.from}
              </>
            )}
          </p>
        </div>
        <div className="relative flex flex-col gap-2.5">
          <Link to="/level" onClick={onClose} className="flex h-14 items-center justify-center rounded-2xl bg-sage-600 text-lg font-semibold text-white">
            ดูเส้นทางของฉัน
          </Link>
          <button type="button" onClick={onClose} className="btn-option h-13 rounded-2xl font-semibold">
            ปิด
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
