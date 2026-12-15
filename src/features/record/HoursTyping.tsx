import { useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { hoursFromParts, splitHours } from '../../domain/pay'

type Props = { label: string; value: number; max: number; onDone: (v: number | null) => void } // null = ยกเลิกหรือพิมพ์ผิด

/** ช่องพิมพ์ [ชม.] [นาที] · Enter ที่ช่องนาที ปุ่มตกลง หรือแตะที่อื่น = ยืนยัน, Esc = ยกเลิก */
export default function HoursTyping({ label, value, max, onDone }: Props) {
  const start = splitHours(value)
  const [h, setH] = useState(start.h ? String(start.h) : '')
  const [m, setM] = useState(start.m ? String(start.m) : '')
  const minutes = useRef<HTMLInputElement>(null)
  const done = useRef(false)
  const finish = (v: number | null) => {
    if (done.current) return
    done.current = true
    onDone(v)
  }
  const commit = () => finish(hoursFromParts(h, m, max))
  const onKey = (field: 'h' | 'm') => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault() // ปิดแค่ช่องพิมพ์ ไม่ปิดทั้งแผ่น
      finish(null)
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      if (field === 'h') minutes.current?.focus()
      else commit()
    }
  }
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) commit()
  }
  const box = 'h-12 w-16 rounded-xl border-[1.5px] border-brand-600 bg-card text-center text-[22px] font-bold outline-none focus:ring-2 focus:ring-brand-600/30'
  const common = { inputMode: 'numeric' as const, autoComplete: 'off', placeholder: '0', className: box, onFocus: (e: FocusEvent<HTMLInputElement>) => e.currentTarget.select() }
  return (
    <div onBlur={onBlur} className="animate-rise-in flex items-center justify-center gap-2 text-[15px] text-ink-soft">
      <input {...common} autoFocus aria-label={`${label} ชั่วโมง`} maxLength={2} enterKeyHint="next" value={h} onChange={(e) => setH(e.target.value)} onKeyDown={onKey('h')} />
      ชม.
      <input {...common} ref={minutes} aria-label={`${label} นาที`} maxLength={3} enterKeyHint="done" value={m} onChange={(e) => setM(e.target.value)} onKeyDown={onKey('m')} />
      นาที
      <button type="button" onClick={commit} className="ml-1 h-12 rounded-xl bg-brand-600 px-4 font-semibold text-white">
        ตกลง
      </button>
    </div>
  )
}
