import { IconChevronLeft, IconChevronRight } from '../../components/icons'
import { daysBetween, formatDayMonth, type ISODate } from '../../domain/dates'
import type { PayCycle } from '../../domain/pay'

/** รอบนี้ผ่านไปแค่ไหน และตัดรอบวันไหน */
export function CycleBar({ cycle, today }: { cycle: PayCycle; today: ISODate }) {
  const left = daysBetween(today, cycle.end)
  const length = daysBetween(cycle.start, cycle.end) + 1
  return (
    <>
      <div aria-hidden="true" className="mt-3.5 h-2 overflow-hidden rounded-full bg-brand-50">
        <div style={{ width: `${Math.min(100, Math.max(0, ((length - Math.max(0, left)) / length) * 100))}%` }} className="h-full rounded-full bg-brand-700" />
      </div>
      <p className="mt-1.5 flex justify-between gap-2 text-sm text-ink-muted">
        <span>{formatDayMonth(cycle.start)}</span>
        <span>
          ตัดรอบ {formatDayMonth(cycle.end)} {left > 0 ? `อีก ${left} วัน` : left === 0 ? 'วันนี้' : ''}
        </span>
      </p>
    </>
  )
}

export type CycleNavProps = {
  onPrev: (() => void) | null
  onNext: (() => void) | null
  onCutoff: () => void
}

export function CycleNav({ onPrev, onNext, onCutoff }: CycleNavProps) {
  return (
    <div className="mt-3 flex gap-2">
      <button type="button" aria-label="รอบก่อน" disabled={!onPrev} onClick={() => onPrev?.()} className="btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-[14px]">
        <IconChevronLeft />
      </button>
      <button type="button" onClick={onCutoff} className="btn-tap h-[46px] flex-1 rounded-[14px] px-2 text-[15px]">
        เปลี่ยนวันตัดรอบนี้
      </button>
      <button type="button" aria-label="รอบถัดไป" disabled={!onNext} onClick={() => onNext?.()} className="btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-[14px]">
        <IconChevronRight />
      </button>
    </div>
  )
}
