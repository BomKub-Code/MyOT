import { useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react'
import { IconCheck } from '../../components/icons'
import { hoursFromParts, splitHours } from '../../domain/pay'

type Size = 'big' | 'row' | 'small'

type Props = {
  label: string
  value: number
  max: number
  size: Size
  onChange: (v: number) => void // ทุกครั้งที่พิมพ์ได้ค่าที่ถูกต้อง → ยอดเงินอัปเดตตาม
  onClose: () => void
}

const SIZE: Record<Size, { box: string; colon: string; unit: string; check: string; icon: number }> = {
  big: { box: 'h-[72px] w-[76px] text-[52px]', colon: 'h-[72px] text-[44px]', unit: 'text-[13px]', check: 'h-11 px-4', icon: 20 },
  row: { box: 'h-[54px] w-[52px] max-[360px]:w-11 text-[28px]', colon: 'h-[54px] text-[24px]', unit: 'text-[11px]', check: 'size-[54px] max-[360px]:size-11', icon: 24 },
  small: { box: 'h-13 w-12 @[17rem]:w-13 text-[22px]', colon: 'h-13 text-[20px]', unit: 'text-[11px]', check: 'size-11 @[17rem]:size-12', icon: 22 },
}

/**
 * พิมพ์ [ชม.] : [นาที] ตรงที่ตัวเลขอยู่ (ไม่มีแถวแยกข้างล่าง)
 * - พิมพ์แล้วค่าเปลี่ยนทันที (ยอดเงินอัปเดตตาม) · ✓ / Enter ที่ช่องนาที / แตะที่อื่น = ปิด
 * - Enter ที่ช่อง ชม. ไปช่องนาที · Esc = กลับไปค่าเดิมแล้วปิด
 * - นาทีเกิน 59 ได้ (เช่น 90 นาที = 1:30)
 */
export default function HoursTyping({ label, value, max, size, onChange, onClose }: Props) {
  const start = useRef(value)
  const init = splitHours(value)
  const [h, setH] = useState(init.h ? String(init.h) : '')
  const [m, setM] = useState(init.m ? String(init.m) : '')
  const [invalid, setInvalid] = useState(false)
  const minutesRef = useRef<HTMLInputElement>(null)
  const closed = useRef(false)
  const s = SIZE[size]

  const update = (nh: string, nm: string) => {
    setH(nh)
    setM(nm)
    const v = hoursFromParts(nh, nm, max)
    setInvalid(v === null)
    if (v !== null) onChange(v)
  }
  const close = (restore = false) => {
    if (closed.current) return
    closed.current = true
    if (restore || invalid) onChange(start.current) // พิมพ์ผิดค้างไว้ = ใช้ค่าเดิม
    onClose()
  }
  const onKey = (field: 'h' | 'm') => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault() // ปิดแค่ช่องพิมพ์ ไม่ปิดทั้งแผ่น
      e.stopPropagation()
      close(true)
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      if (field === 'h') minutesRef.current?.focus()
      else close()
    }
  }
  // แตะที่อื่นนอกช่องแก้ = ปิด (ย้ายระหว่างช่อง ชม./นาที/ปุ่ม ✓ ไม่นับ)
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close()
  }

  const box = `${s.box} rounded-xl border-[1.5px] bg-card text-center font-bold tabular-nums leading-none outline-none placeholder:text-placeholder focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30 ${
    invalid ? 'border-danger bg-danger-tint' : 'border-icon'
  }`
  const field = (unit: string, input: ReactNode) => (
    <span className="flex flex-col items-center gap-0.5">
      {input}
      <span className={`${s.unit} leading-none text-ink-muted`}>{unit}</span>
    </span>
  )
  const common = {
    inputMode: 'numeric' as const,
    autoComplete: 'off',
    placeholder: '0',
    className: box,
    onFocus: (e: FocusEvent<HTMLInputElement>) => e.currentTarget.select(),
  }
  const inputs = (
    <span className="flex items-start gap-1">
      {field(
        'ชม.',
        <input {...common} autoFocus aria-label={`${label} ชั่วโมง`} maxLength={2} enterKeyHint="next" value={h} onChange={(e) => update(e.target.value, m)} onKeyDown={onKey('h')} />,
      )}
      <span className={`${s.colon} flex items-center pb-[0.1em] font-bold leading-none text-ink-muted`} aria-hidden="true">
        :
      </span>
      {field(
        'นาที',
        <input {...common} ref={minutesRef} aria-label={`${label} นาที`} maxLength={3} enterKeyHint="done" value={m} onChange={(e) => update(h, e.target.value)} onKeyDown={onKey('m')} />,
      )}
    </span>
  )
  const check = (
    <button
      type="button"
      onClick={() => close()}
      aria-label={`เสร็จ ${label}`}
      className={`${s.check} flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-act font-bold text-on-act active:scale-95`}
    >
      <IconCheck size={s.icon} />
      {size === 'big' && 'เสร็จ'}
    </button>
  )

  return (
    <div role="group" aria-label={`พิมพ์ ${label}`} onBlur={onBlur} className="animate-pop flex items-center gap-2">
      {size === 'big' ? (
        <span className="flex flex-col items-center gap-2">
          {inputs}
          {check}
        </span>
      ) : (
        <>
          {inputs}
          {check}
        </>
      )}
    </div>
  )
}
