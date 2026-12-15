import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { IconMinus, IconPlus } from '../../components/icons'
import { formatDuration, fromMinutes, hoursFromParts, splitHours, toMinutes } from '../../domain/pay'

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
 * - แตะตัวเลข → ช่อง [ชม.] [นาที] แยกกัน พิมพ์นาทีได้ทุกค่า (เช่น 5 นาที)
 *   Enter ที่ช่อง ชม. ไปช่องนาที, Enter ที่ช่องนาที/ปุ่มตกลง/แตะที่อื่น = ยืนยัน, Esc = ยกเลิก
 */
export default function HoursStepper({ label, hint, color, value, onChange, stepMinutes = 30, max = 16 }: Props) {
  const id = useId()
  const [draft, setDraft] = useState<{ h: string; m: string } | null>(null) // null = ไม่ได้กำลังพิมพ์
  const [invalid, setInvalid] = useState(false)
  const minutesRef = useRef<HTMLInputElement>(null)
  const totalMax = max * 60
  const minutes = toMinutes(value)
  const { h, m } = splitHours(value)

  const step = (delta: number) => onChange(fromMinutes(Math.min(totalMax, Math.max(0, minutes + delta))))

  const open = () => setDraft({ h: h === 0 && m === 0 ? '' : String(h), m: m === 0 ? '' : String(m) })
  const close = () => setDraft(null)
  const commit = () => {
    if (!draft) return
    const parsed = hoursFromParts(draft.h, draft.m, max)
    if (parsed === null) {
      setInvalid(true) // พิมพ์ผิด → กลับไปค่าเดิม แล้วกระพริบเตือน
      setTimeout(() => setInvalid(false), 600)
    } else {
      onChange(parsed)
    }
    close()
  }

  const onKey = (field: 'h' | 'm') => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') close()
    if (e.key === 'Enter') {
      e.preventDefault()
      if (field === 'h') minutesRef.current?.focus()
      else commit()
    }
  }
  // แตะที่อื่นนอกช่องแก้ = ยืนยัน (ย้ายระหว่างช่อง ชม./นาที/ปุ่มตกลง ไม่นับ)
  const onEditorBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) commit()
  }

  const btn = 'flex size-11 @[17rem]:size-12 shrink-0 items-center justify-center rounded-full btn-tap'
  const field =
    'h-12 w-14 @[17rem]:w-16 rounded-xl border-[1.5px] border-brand-600 bg-card text-center text-[22px] font-bold tabular-nums outline-none focus:ring-2 focus:ring-brand-600/30'

  return (
    <div className="@container border-b border-divider last:border-b-0">
      <div className="flex min-h-[72px] items-center gap-2 @[17rem]:gap-3">
        <span className={`size-3 shrink-0 rounded-full ${color}`} aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[17px] font-semibold whitespace-nowrap">{label}</span>
          <span className="text-[13px] leading-snug text-ink-muted">{hint}</span>
        </div>
        <button type="button" className={btn} aria-label={`ลด ${label} 30 นาที`} onClick={() => step(-stepMinutes)} disabled={minutes <= 0}>
          <IconMinus />
        </button>
        {/* key = ค่า → เปลี่ยนค่าแล้วตัวเลขเด้งเบา ๆ */}
        <button
          key={minutes}
          type="button"
          onClick={draft ? commit : open}
          aria-expanded={draft !== null}
          aria-controls={`${id}-edit`}
          aria-label={`${label} ${formatDuration(value)} แตะเพื่อพิมพ์ชั่วโมงและนาที`}
          className={`animate-pop flex h-13 w-14 shrink-0 @[17rem]:w-16 flex-col items-center justify-center rounded-xl border-[1.5px] leading-tight ${
            invalid ? 'border-danger bg-danger-tint' : 'border-icon bg-card'
          }`}
        >
          <span className="text-[22px] font-bold tabular-nums">{m === 0 ? h : `${h}:${String(m).padStart(2, '0')}`}</span>
          <span className="text-xs text-ink-muted">{m === 0 ? 'ชม.' : 'ชม.:นาที'}</span>
        </button>
        <button type="button" className={btn} aria-label={`เพิ่ม ${label} 30 นาที`} onClick={() => step(stepMinutes)} disabled={minutes >= totalMax}>
          <IconPlus />
        </button>
      </div>

      {draft && (
        <div id={`${id}-edit`} onBlur={onEditorBlur} className="animate-rise-in flex items-center justify-end gap-2 pb-3">
          <input
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
            aria-label={`${label} ชั่วโมง`}
            inputMode="numeric"
            enterKeyHint="next"
            autoComplete="off"
            placeholder="0"
            maxLength={2}
            value={draft.h}
            onChange={(e) => setDraft({ ...draft, h: e.target.value })}
            onKeyDown={onKey('h')}
            className={field}
          />
          <span className="text-[15px] text-ink-soft">ชม.</span>
          <input
            ref={minutesRef}
            onFocus={(e) => e.currentTarget.select()}
            aria-label={`${label} นาที`}
            inputMode="numeric"
            enterKeyHint="done"
            autoComplete="off"
            placeholder="0"
            maxLength={3}
            value={draft.m}
            onChange={(e) => setDraft({ ...draft, m: e.target.value })}
            onKeyDown={onKey('m')}
            className={field}
          />
          <span className="text-[15px] text-ink-soft">นาที</span>
          <button type="button" onClick={commit} className="ml-1 h-12 rounded-xl bg-brand-600 px-4 font-semibold text-white">
            ตกลง
          </button>
        </div>
      )}
    </div>
  )
}
