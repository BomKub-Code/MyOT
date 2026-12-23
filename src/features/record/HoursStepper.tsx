import { useState } from 'react'
import { IconMinus, IconPlus } from '../../components/icons'
import { formatDuration, fromMinutes, splitHours, toMinutes } from '../../domain/pay'
import HoursTyping from './HoursTyping'

type Props = {
  label: string
  hint: string
  color: string // คลาสสีจุด เช่น bg-rate-15
  value: number // ชั่วโมง (ทศนิยม ละเอียดถึงนาที)
  onChange: (v: number) => void
  stepMinutes?: number
  max?: number // ชั่วโมง
}

/**
 * แถวกรอกชั่วโมง 1 เรท: [−] ตัวเลข [+]
 * - ปุ่ม −/+ ทีละ 30 นาที ให้กดเร็ว
 * - แตะตัวเลข → พิมพ์ [ชม.] : [นาที] ตรงนั้นเลย (แทนที่ปุ่ม −/+ ระหว่างพิมพ์) พิมพ์นาทีได้ทุกค่า เช่น 5 นาที
 */
export default function HoursStepper({ label, hint, color, value, onChange, stepMinutes = 30, max = 16 }: Props) {
  const [typing, setTyping] = useState(false)
  const totalMax = max * 60
  const minutes = toMinutes(value)
  const { h, m } = splitHours(value)

  const step = (delta: number) => onChange(fromMinutes(Math.min(totalMax, Math.max(0, minutes + delta))))
  const btn = 'flex size-11 @[17rem]:size-12 shrink-0 items-center justify-center rounded-full btn-tap'

  return (
    <div className="@container border-b border-divider last:border-b-0">
      <div className="flex min-h-[72px] items-center gap-2 @[17rem]:gap-3">
        <span className={`size-3 shrink-0 rounded-full ${color}`} aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[17px] font-semibold whitespace-nowrap">{label}</span>
          <span className="text-[13px] leading-snug text-ink-muted">{hint}</span>
        </div>
        {typing ? (
          <HoursTyping label={label} size="small" value={value} max={max} onChange={onChange} onClose={() => setTyping(false)} />
        ) : (
          <>
            <button type="button" className={btn} aria-label={`ลด ${label} 30 นาที`} onClick={() => step(-stepMinutes)} disabled={minutes <= 0}>
              <IconMinus />
            </button>
            {/* key = ค่า → เปลี่ยนค่าแล้วตัวเลขเด้งเบา ๆ */}
            <button
              key={minutes}
              type="button"
              onClick={() => setTyping(true)}
              aria-label={`${label} ${formatDuration(value)} แตะเพื่อพิมพ์ชั่วโมงและนาที`}
              className="animate-pop flex h-13 w-14 shrink-0 @[17rem]:w-16 flex-col items-center justify-center rounded-xl border-[1.5px] border-icon bg-card leading-tight"
            >
              <span className="text-[22px] font-bold tabular-nums">{m === 0 ? h : `${h}:${String(m).padStart(2, '0')}`}</span>
              <span className="text-xs text-ink-muted">{m === 0 ? 'ชม.' : 'ชม.:นาที'}</span>
            </button>
            <button type="button" className={btn} aria-label={`เพิ่ม ${label} 30 นาที`} onClick={() => step(stepMinutes)} disabled={minutes >= totalMax}>
              <IconPlus />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
