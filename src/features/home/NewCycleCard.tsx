import { IconChevronRight } from '../../components/icons'
import { formatDayMonth } from '../../domain/dates'
import { formatAmount, formatDuration, type CycleSummary, type PayCycle } from '../../domain/pay'
import { useCountUp } from '../../lib/useCountUp'
import { MASK, useHideAmounts } from '../../lib/useHideAmounts'

/** ระหว่างรอเงินรอบก่อน: รอบใหม่สะสมไปถึงไหนแล้ว (ลง OT วันนี้แล้วเห็นยอดขยับตรงนี้) */
export default function NewCycleCard({ cycle, summary: s, onOpen }: { cycle: PayCycle; summary: CycleSummary; onOpen: () => void }) {
  const { hidden } = useHideAmounts()
  const { shown, gain } = useCountUp(s.net, cycle.start)
  const ot = s.hours.hours1 + s.hours.hours15 + s.hours.hours2 + s.hours.hours3
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-2.5 rounded-[24px] border border-line bg-card px-5 py-3.5 text-left">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] text-ink-muted">
          รอบใหม่ {formatDayMonth(cycle.start)} – {formatDayMonth(cycle.end)}
        </span>
        <b className="block text-xl leading-snug">
          {hidden ? MASK : formatAmount(shown)} <span className="text-base font-medium">บาท</span>
          {gain > 0 && !hidden && <span className="animate-rise-in ml-2 inline-block rounded-full bg-act px-2.5 text-[15px] font-bold text-on-act">+{formatAmount(gain)}</span>}
        </b>
        {ot > 0 && <span className="block text-[15px] text-ink-muted">OT {formatDuration(ot)}</span>}
      </span>
      <IconChevronRight className="shrink-0 text-ink-muted" />
    </button>
  )
}
