import { useRef, useState, type KeyboardEvent } from 'react'
import { IconMinus, IconPlus } from '../../components/icons'
import { formatHours, parseHoursInput } from '../../domain/pay'

type Props = {
  label: string
  hint: string
  color: string // คลาสสีจุด เช่น bg-rate-15
  value: number
  onChange: (v: number) => void
  step?: number
  max?: number
}

/**
 * แถวกรอกชั่วโมง 1 เรท: [−] ตัวเลข [+]
 * แตะที่ตัวเลขเพื่อพิมพ์เองได้ (เช่น 8, 2.5, 2:30) กด Enter/ออกจากช่องเพื่อยืนยัน, Esc ยกเลิก
 */
export default function HoursStepper({ label, hint, color, value, onChange, step = 0.5, max = 16 }: Props) {
  const [text, setText] = useState<string | null>(null) // null = ไม่ได้กำลังพิมพ์
  const [invalid, setInvalid] = useState(false)
  const cancelled = useRef(false) // กด Esc → ไม่บันทึกค่าที่พิมพ์ตอนออกจากช่อง
  const set = (v: number) => onChange(Math.min(max, Math.max(0, Math.round(v * 2) / 2)))

  const commit = () => {
    if (cancelled.current || text === null) {
      cancelled.current = false
      setText(null)
      return
    }
    const parsed = parseHoursInput(text, max)
    if (parsed === null) {
      setInvalid(true) // พิมพ์ผิดรูปแบบ → กลับไปค่าเดิม แล้วกระพริบเตือน
      setTimeout(() => setInvalid(false), 600)
    } else {
      onChange(parsed)
    }
    setText(null)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur()
    if (e.key === 'Escape') {
      cancelled.current = true
      e.currentTarget.blur()
    }
  }

  const btn = 'flex size-12 shrink-0 items-center justify-center rounded-full border border-[#D9D5CB] bg-[#F9F8F5] text-ink disabled:opacity-35'
  const editing = text !== null

  return (
    <div className="flex min-h-[72px] items-center gap-3 border-b border-[#EFEDE7] last:border-b-0">
      <span className={`size-3 shrink-0 rounded-full ${color}`} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-[17px] font-semibold">{label}</span>
        <span className="text-[13px] text-ink-muted">{hint}</span>
      </div>
      <button type="button" className={btn} aria-label={`ลด ${label}`} onClick={() => set(value - step)} disabled={value <= 0}>
        <IconMinus />
      </button>
      <label className="flex w-[56px] flex-col items-center leading-tight">
        <span className="sr-only">{`ชั่วโมง ${label} (พิมพ์ได้)`}</span>
        {/* key = ค่า → เปลี่ยนค่าแล้วตัวเลขเด้งเบา ๆ (ระหว่างพิมพ์ค่ายังไม่เปลี่ยน ช่องจึงไม่ถูกสร้างใหม่และไม่หลุดโฟกัส) */}
        <input
          key={value}
          type="text"
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          value={editing ? text : formatHours(value)}
          onFocus={(e) => {
            cancelled.current = false
            setText(formatHours(value))
            e.currentTarget.select()
          }}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={onKeyDown}
          aria-invalid={invalid}
          className={`h-9 w-full rounded-lg border-b-2 border-dashed bg-transparent text-center text-[22px] font-bold tabular-nums outline-none transition-colors focus:border-solid focus:border-sage-600 focus:bg-sage-50 ${
            invalid ? 'border-danger bg-[#FBF3EF]' : 'border-[#D9D5CB]'
          } ${editing ? '' : 'animate-pop'}`}
        />
        <span className="mt-0.5 text-xs text-ink-muted">ชม.</span>
      </label>
      <button type="button" className={btn} aria-label={`เพิ่ม ${label}`} onClick={() => set(value + step)} disabled={value >= max}>
        <IconPlus />
      </button>
    </div>
  )
}
