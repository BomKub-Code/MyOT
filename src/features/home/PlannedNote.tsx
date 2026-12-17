import { Link } from 'react-router'
import { IconCalendar } from '../../components/icons'
import { useEntriesQuery } from '../../data/queries'
import { addDays, type ISODate } from '../../domain/dates'
import { plannedOf } from '../../domain/dayRecord'
import { formatAmount, formatDuration, inRange, profileCycleFor, summarizeCycle, type PayCycle } from '../../domain/pay'
import { hasWage } from '../../domain/salary'
import type { IncomeItem, OtEntry, Profile } from '../../domain/types'
import { MASK, useHideAmounts } from '../../lib/useHideAmounts'

type Props = { profile: Profile; items: IncomeItem[]; entries: OtEntry[]; cycle: PayCycle; today: ISODate; word?: string }

/** วันที่ลงล่วงหน้าไว้ในรอบนี้และรอบหน้า บอกแยกจากยอดเงินจริง เพราะยังไม่ได้ทำ */
export default function PlannedNote({ profile, items, entries, cycle, today, word = 'รอบนี้' }: Props) {
  const next = profileCycleFor(profile, addDays(cycle.end, 1))
  const nextEntries = useEntriesQuery({ start: next.start, end: next.end }).data ?? []
  const rows = [
    { word, cycle, entries },
    { word: 'รอบหน้า', cycle: next, entries: nextEntries },
  ].flatMap(({ word, cycle: c, entries: all }) => {
    const s = summarizeCycle(profile, items, all, c, today, true)
    const planned = plannedOf(all.filter((e) => inRange(e.workDate, c.start, c.end)), today, { payType: s.payType, wage: s.wage }, items)
    return planned ? [{ word, planned, s }] : []
  })
  if (rows.length === 0) return null
  return (
    <Link to="/calendar" className="flex items-start gap-3 rounded-[20px] border-2 border-dashed border-brand-700 bg-brand-50 px-4 py-3">
      <IconCalendar className="mt-0.5 shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col gap-2.5 text-[15px] leading-snug">
        {rows.map((r) => (
          <Row key={r.word} {...r} showMoney={hasWage(profile)} />
        ))}
      </span>
    </Link>
  )
}

type RowProps = { word: string; planned: NonNullable<ReturnType<typeof plannedOf>>; s: ReturnType<typeof summarizeCycle>; showMoney: boolean }

function Row({ word, planned, s, showMoney }: RowProps) {
  const { hidden } = useHideAmounts()
  const detail = [
    planned.hours > 0 && `OT ${formatDuration(planned.hours)}`,
    showMoney && !hidden && planned.amount > 0 && `ได้เพิ่ม ${formatAmount(planned.amount)} บาท`,
  ].filter(Boolean).join(' ')
  return (
    <span className="block">
      <b className="block font-semibold">
        {word}ลงล่วงหน้าไว้ {planned.days} วัน
      </b>
      {detail && <span className="block">{detail}</span>}
      {showMoney && (
        <span className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-3">
          <span>ถ้าทำตามนี้ {s.deductions.length > 0 ? 'เงินเข้าประมาณ' : 'ได้รวมประมาณ'}</span>
          <b className="text-lg">{hidden ? MASK : `${formatAmount(s.net)} บาท`}</b>
        </span>
      )}
    </span>
  )
}
