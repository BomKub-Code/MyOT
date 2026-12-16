import { Link } from 'react-router'
import { IconCalendar } from '../../components/icons'
import { formatAmount, formatDuration } from '../../domain/pay'
import { useHideAmounts } from '../../lib/useHideAmounts'

type Props = { days: number; hours: number; amount: number; showMoney: boolean }

/** วันที่ลงล่วงหน้าไว้ในรอบนี้ บอกแยกจากยอดเงิน เพราะยังไม่ได้ทำจริง */
export default function PlannedNote({ days, hours, amount, showMoney }: Props) {
  const { hidden } = useHideAmounts()
  const detail = [hours > 0 && `OT ${formatDuration(hours)}`, showMoney && !hidden && amount > 0 && `อีกประมาณ ${formatAmount(amount)} บาท`].filter(Boolean).join(' ')
  return (
    <Link to="/calendar" className="flex min-h-15 items-center gap-3 rounded-[20px] border-2 border-dashed border-brand-700 bg-brand-50 px-4 py-2.5">
      <IconCalendar className="shrink-0" />
      <span className="min-w-0 flex-1 text-[15px] leading-snug">
        <b className="block font-semibold">ลงล่วงหน้าไว้ {days} วัน</b>
        {detail && <span className="block">{detail}</span>}
      </span>
    </Link>
  )
}
