import { useState } from 'react'
import { Link } from 'react-router'
import { IconChevronRight } from '../../components/icons'
import { Card } from '../../components/ui'
import { formatMonthYear, type ISODate } from '../../domain/dates'
import { weekInsight } from '../../domain/home'
import { formatDuration, splitHours, type PayCycle, type WeekOt } from '../../domain/pay'
import { useCountUp } from '../../lib/useCountUp'
import WeeklyChart from '../summary/WeeklyChart'
import { CycleBar, CycleNav, type CycleNavProps } from './Cycle'

type Props = CycleNavProps & {
  cycle: PayCycle
  weeks: WeekOt[]
  workDays: number
  otDays: number
  today: ISODate
  daily: boolean
  onToday: (() => void) | null
}

/** หน้าหลักของคนที่ยังไม่ใส่เงินเดือน: ชั่วโมงแทนยอดเงิน */
export default function HoursCard({ cycle, weeks, workDays, otDays, today, daily, onToday, ...nav }: Props) {
  const [open, setOpen] = useState(onToday !== null)
  const total = weeks.reduce((sum, w) => sum + (w.hours ?? 0), 0)
  const { gain } = useCountUp(total, cycle.start)
  const { h, m } = splitHours(total)
  const insight = weekInsight(weeks, today)
  return (
    <>
      <Card className="rounded-[24px] px-5 py-[18px]">
        <h2 className="text-base font-medium text-ink-muted">{onToday ? `OT รอบ ${formatMonthYear(cycle.year, cycle.month)}` : 'OT รอบนี้'}</h2>
        {total > 0 && (
          <p className="text-[54px] leading-[1.15] font-bold tracking-tight">
            {h > 0 && <Part n={h} unit="ชม." />} {m > 0 && <Part n={m} unit="นาที" />}
          </p>
        )}
        {gain > 0 && (
          <p className="animate-rise-in mt-1">
            <span className="inline-block rounded-full bg-act px-3 py-0.5 text-base font-bold text-on-act">+{formatDuration(gain)}</span>
          </p>
        )}
        {workDays > 0 && (
          <p className="mt-1 text-[15px] text-ink-muted">
            ทำงาน {workDays} วัน มี OT {otDays} วัน
          </p>
        )}
        <div className="pt-4">
          <WeeklyChart key={cycle.start} weeks={weeks} today={today} />
        </div>
        {insight && <p className="mt-3 font-semibold">{insight}</p>}
        <CycleBar cycle={cycle} today={today} />
        {open && (
          <div className="animate-rise-in">
            <CycleNav {...nav} />
          </div>
        )}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn-tap mt-3 h-[46px] w-full rounded-[14px] text-base">
          {open ? 'ซ่อน' : 'ดูรอบก่อน หรือเปลี่ยนวันตัดรอบ'}
        </button>
        {onToday && (
          <button type="button" onClick={onToday} className="mt-2 h-[46px] w-full rounded-[14px] bg-brand-600 font-semibold text-white">
            กลับไปรอบนี้
          </button>
        )}
      </Card>
      {!onToday && (
        <Link to="/settings/income" state={{ from: 'home' }} className="flex min-h-15 items-center gap-2.5 rounded-[24px] border border-line bg-card px-5 py-2.5 font-semibold">
          <span className="flex-1">ใส่{daily ? 'ค่าแรง' : 'เงินเดือน'}เพื่อดูยอดเงิน</span>
          <IconChevronRight className="shrink-0 text-ink-muted" />
        </Link>
      )}
    </>
  )
}

function Part({ n, unit }: { n: number; unit: string }) {
  return (
    <>
      {n}
      <span className="text-[22px] font-semibold tracking-normal"> {unit}</span>
    </>
  )
}
