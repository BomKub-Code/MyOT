import { IconMinus, IconPlus } from '../../components/icons'
import { formatHours } from '../../domain/pay'

type Props = {
  label: string
  hint: string
  color: string // คลาสสีจุด เช่น bg-rate-15
  value: number
  onChange: (v: number) => void
  step?: number
  max?: number
}

/** แถวกรอกชั่วโมง 1 เรท: [−] ค่า [+] */
export default function HoursStepper({ label, hint, color, value, onChange, step = 0.5, max = 16 }: Props) {
  const set = (v: number) => onChange(Math.min(max, Math.max(0, Math.round(v * 2) / 2)))
  const btn = 'flex size-12 shrink-0 items-center justify-center rounded-full border border-[#D9D5CB] bg-[#F9F8F5] text-ink disabled:opacity-35'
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
      <output aria-live="polite" aria-label={`${label} ${formatHours(value)} ชั่วโมง`} className="flex w-[52px] flex-col items-center leading-tight">
        <span key={value} className="animate-pop text-[22px] font-bold tabular-nums">{formatHours(value)}</span>
        <span className="text-xs text-ink-muted">ชม.</span>
      </output>
      <button type="button" className={btn} aria-label={`เพิ่ม ${label}`} onClick={() => set(value + step)} disabled={value >= max}>
        <IconPlus />
      </button>
    </div>
  )
}
