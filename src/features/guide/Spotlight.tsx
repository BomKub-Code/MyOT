import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  target: RefObject<HTMLElement | null>
  side: 'below' | 'above' // กล่องข้อความอยู่ใต้หรือเหนือส่วนที่ชี้
  arrow?: 'left' | 'center' | 'right'
  step: number // ลำดับที่แสดง (1-based)
  total: number
  title: string
  body: string
  onEscape: () => void
  children: ReactNode // ปุ่ม
}

type Box = { x: number; y: number; w: number; h: number; vw: number; vh: number; bubble: number }
const PAD = 8 // ขอบสว่างรอบส่วนที่ชี้
const GAP = 22
const EDGE = 12

/**
 * ฉากมืดที่เจาะช่องตรงส่วนที่ต้องกด: ปุ่มจริงข้างใต้กดได้ตามปกติ ที่อื่นกดไม่ได้
 * (clip-path ตัดทั้งภาพและการแตะ จึงไม่ต้องย้ายปุ่มขึ้นมาทับฉาก)
 */
export default function Spotlight({ target, side, arrow = 'center', step, total, title, body, onEscape, children }: Props) {
  const bubbleRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box | null>(null)

  // วัดตำแหน่งทุกเฟรมระหว่างไกด์เปิดอยู่ ตามทันทั้งเลื่อนจอ คีย์บอร์ดขึ้น และช่องพิมพ์ที่เปิดเพิ่ม
  useLayoutEffect(() => {
    let id = 0
    const measure = () => {
      const r = target.current?.getBoundingClientRect()
      if (r) {
        const next: Box = {
          x: r.left, y: r.top, w: r.width, h: r.height,
          vw: window.innerWidth, vh: window.innerHeight, bubble: bubbleRef.current?.offsetHeight ?? 0,
        }
        setBox((prev) => (prev && (Object.keys(next) as (keyof Box)[]).every((k) => Math.abs(prev[k] - next[k]) < 0.5) ? prev : next))
      }
      id = requestAnimationFrame(measure)
    }
    measure()
    return () => cancelAnimationFrame(id)
  }, [target])

  // เปลี่ยนขั้น: เลื่อนให้เห็นทั้งส่วนที่ชี้และกล่องข้อความ แล้วย้ายโฟกัสมาที่กล่อง (โปรแกรมอ่านจอจะอ่านให้)
  useEffect(() => {
    const bubble = bubbleRef.current
    const r = target.current?.getBoundingClientRect()
    if (!bubble || !r) return
    bubble.focus({ preventScroll: true })
    const nav = document.querySelector('nav')?.offsetHeight ?? 0
    const need = bubble.offsetHeight + GAP + EDGE
    const bottomLimit = window.innerHeight - nav - EDGE
    const fits =
      side === 'below'
        ? r.top >= EDGE && r.bottom + need <= window.innerHeight
        : r.top - need >= 0 && r.bottom <= bottomLimit
    if (fits) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollBy({ top: side === 'below' ? r.top - EDGE - PAD : r.bottom - bottomLimit, behavior: calm ? 'auto' : 'smooth' })
  }, [target, side, step])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Esc ในช่องพิมพ์ = ยกเลิกการพิมพ์ ไม่ใช่ปิดไกด์
      if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement)) onEscape()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onEscape])

  const top = !box
    ? 0
    : side === 'below'
      ? Math.max(EDGE, Math.min(box.y + box.h + GAP, box.vh - box.bubble - EDGE))
      : Math.max(EDGE, box.y - GAP - box.bubble)

  return createPortal(
    <>
      <div
        aria-hidden="true"
        data-guide-scrim
        className="animate-fade-in fixed inset-0 z-40 bg-black/60"
        style={box ? { clipPath: holePath(box) } : undefined}
      />
      <div
        ref={bubbleRef}
        role="dialog"
        aria-labelledby="guide-title"
        aria-describedby="guide-body"
        tabIndex={-1}
        className="fixed inset-x-4 z-50 mx-auto max-w-[calc(28rem-2rem)] rounded-[20px] border border-line bg-card p-[18px] outline-none"
        style={{ top, visibility: box?.bubble ? undefined : 'hidden' }}
      >
        <span
          aria-hidden="true"
          className={`absolute size-[18px] rotate-45 rounded-[4px] bg-card ${side === 'below' ? '-top-2' : '-bottom-2'} ${
            arrow === 'left' ? 'left-11' : arrow === 'right' ? 'right-[30px]' : 'left-1/2 -ml-2'
          }`}
        />
        <div key={step} className="animate-fade-in flex flex-col gap-1.5">
          <p className="text-sm text-ink-muted">
            ขั้นที่ {step} จาก {total}
          </p>
          <h2 id="guide-title" className="text-[21px] leading-snug font-bold">
            {title}
          </h2>
          <p id="guide-body" className="leading-relaxed text-ink-2">
            {body}
          </p>
          <div className="mt-2.5 flex gap-2">{children}</div>
        </div>
      </div>
    </>,
    document.body,
  )
}

/** สี่เหลี่ยมเต็มจอ เจาะช่องมุมมนตรงกลาง (evenodd) */
function holePath({ x, y, w, h, vw, vh }: Box): string {
  const r = 20
  const l = Math.max(0, x - PAD), t = y - PAD, R = Math.min(vw, x + w + PAD), b = y + h + PAD
  const a = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`
  return `path(evenodd, "M0 0H${vw}V${vh}H0Z M${l + r} ${t}H${R - r}${a(r, r)}V${b - r}${a(-r, r)}H${l + r}${a(-r, -r)}V${t + r}${a(r, -r)}Z")`
}
