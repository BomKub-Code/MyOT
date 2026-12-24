import { useState } from 'react'
import { useSearchParams } from 'react-router'
import LoadError from '../components/LoadError'
import { PageSkeleton } from '../components/Skeleton'
import { Card } from '../components/ui'
import { useEntriesQuery, useHistoryLimit, useIncomeItemsQuery, useProfileQuery } from '../data/queries'
import { isPaidOut } from '../domain/actualPay'
import { addDays, isISODate, parts, todayISO, type ISODate } from '../domain/dates'
import { kindOf } from '../domain/dayRecord'
import { incomeHistory, recentCycles } from '../domain/incomeHistory'
import { entryOtAmount, inRange, isPaydayOn, paydayFor, paydayText, profileCycleFor, summarizeCycle, totalHours, unpaidCycle, weeklyOt } from '../domain/pay'
import { hasWage } from '../domain/salary'
import CalendarView from '../features/calendar/CalendarView'
import HomeHeader from '../features/home/HomeHeader'
import HoursCard from '../features/home/HoursCard'
import IncomeChart from '../features/home/IncomeChart'
import MoneyCard from '../features/home/MoneyCard'
import NewCycleCard from '../features/home/NewCycleCard'
import PayCheck from '../features/home/PayCheck'
import PlannedNote from '../features/home/PlannedNote'
import TodayCard from '../features/home/TodayCard'
import { useLevelQuery } from '../features/level/useLevel'
import { useIsDuo } from '../lib/useMediaQuery'

/**
 * หน้าหลัก: วันนี้ต้องทำอะไร → รอบนี้ได้เท่าไหร่ → สัปดาห์ไหนหนัก (?d=วันใดก็ได้ในรอบ เพื่อดูรอบอื่น)
 * ตัดรอบแล้วแต่เงินยังไม่ออก: เปิดมาเจอรอบที่รอเงินก่อน รอบใหม่อยู่การ์ดเล็กใต้ยอด
 */
export default function HomePage() {
  const today = todayISO()
  const [params, setParams] = useSearchParams()
  const d = params.get('d')
  const duo = useIsDuo()
  const t = parts(today)
  const [month, setMonth] = useState({ year: t.year, month: t.month })

  // ข้อมูลจากที่จำไว้ (รอบปัจจุบันถูกโหลดไว้ล่วงหน้าตั้งแต่เปิดแอป)
  const profile = useProfileQuery().data
  const { level, error: levelError } = useLevelQuery()
  const { viewFrom } = useHistoryLimit(profile)
  const now = profile ? profileCycleFor(profile, today) : null
  const { data: nowEntries, error: nowError } = useEntriesQuery(now)
  const unpaid = profile && hasWage(profile) ? unpaidCycle(profile, today) : null
  const { data: unpaidEntries, error: unpaidError } = useEntriesQuery(unpaid)
  // เริ่มใช้แอปหลังรอบนั้นจบและไม่ได้ลงย้อนหลัง = ไม่มียอดให้รอ
  const waiting = unpaid && (!profile?.startedOn || profile.startedOn <= unpaid.end || !!unpaidEntries?.length) ? unpaid : null
  const asked = isISODate(d ?? undefined) && d! <= today ? d! : (waiting?.start ?? today)
  const anchor = viewFrom && asked < viewFrom ? viewFrom : asked // ไม่ย้อนไปก่อนรอบที่เริ่มใช้แอป
  const { data: items, error: itemsError } = useIncomeItemsQuery()
  const range = profile ? profileCycleFor(profile, anchor) : null
  const { data: entries, error: entriesError } = useEntriesQuery(range ? { start: range.start, end: range.end } : null)
  // กราฟรายได้: 6 รอบล่าสุด (ดูรอบที่เก่ากว่านั้น = 6 รอบที่จบที่รอบนั้น)
  const HISTORY = 6
  const latest = profile ? recentCycles(profile, today, HISTORY, viewFrom) : null
  const history = profile && latest && anchor < latest[0].start ? recentCycles(profile, anchor, HISTORY, viewFrom) : latest
  const historyRange = history ? { start: history[0].start, end: history[history.length - 1].end } : null
  const { data: historyEntries, error: historyError } = useEntriesQuery(historyRange)

  if (levelError || itemsError || entriesError || nowError || unpaidError || historyError) return <LoadError />
  if (!profile || !items || !entries || !level || !now || !nowEntries || !history || !historyEntries || (unpaid && !unpaidEntries)) return <PageSkeleton cards={[170, 260, 180]} />

  const cycle = profileCycleFor(profile, anchor)
  const isCurrent = cycle.start === now.start
  const home = waiting ?? now // รอบที่เห็นเมื่อเปิดแอป
  const isHome = cycle.start === home.start
  const isFirst = viewFrom !== null && cycle.start <= viewFrom
  const s = summarizeCycle(profile, items, entries, cycle, today)
  const payday = paydayFor(cycle, profile)
  const done = entries.filter((e) => inRange(e.workDate, cycle.start, cycle.end) && e.workDate <= today) // วันที่ลงล่วงหน้ายังไม่นับ
  const holidays = done.filter((e) => kindOf(e, s.payType) === 'holiday')
  const isNew = !level.hasEntries
  // เงินออกวันนี้ได้ทั้งของรอบนี้ (จ่ายวันสิ้นรอบ) และรอบก่อน (จ่ายหลังตัดรอบ)
  const wage = hasWage(profile) // ยังไม่ใส่เงินเดือน = ไม่มีเรื่องเงินทั้งหน้า
  const isPayday = wage && isPaydayOn(profile, today)

  const view = (date: ISODate | null) => setParams(date ? { d: date } : {}, { preventScrollReset: true })
  const goNext = () => {
    const next = addDays(cycle.end, 1)
    view(next === home.start ? null : next)
  }

  // เทียบกับสลิป: หน้าแรกถามรอบล่าสุดที่เงินเข้าแล้ว · ดูรอบเก่าอยู่ = ถามของรอบนั้น
  const paid = wage
    ? (isHome ? [...history].reverse() : [cycle]).find((c) => isPaidOut(profile, c, paydayFor(c, profile), today))
    : undefined
  const paidEntries = isHome ? historyEntries : entries
  const paidSummary = paid ? summarizeCycle(profile, items, paidEntries, paid, today) : null
  const payCheck = (part: 'ask' | 'row') =>
    paid && paidSummary && paidSummary.net > 0 ? (
      <PayCheck key={`${part}-${paid.start}`} part={part} profile={profile} cycle={paid} summary={paidSummary} entries={paidEntries} />
    ) : null

  const weeks = weeklyOt(cycle, entries, today)
  const nav = {
    onPrev: isFirst ? null : () => view(addDays(cycle.start, -1) === home.end ? null : addDays(cycle.start, -1)),
    onNext: isCurrent ? null : goNext,
    onToday: isHome ? null : () => view(null),
  }
  const chart = (
    <Card className="rounded-[24px] px-5 py-[18px]">
      <IncomeChart
        rows={incomeHistory(profile, items, historyEntries, history, today)}
        selected={cycle.start}
        daily={s.payType === 'daily'}
        onPick={(start) => view(start === home.start ? null : start)}
      />
    </Card>
  )

  return (
    <div className="flex flex-col gap-4 tabular-nums duo:gap-5">
      <HomeHeader name={profile.displayName ?? ''} level={level} today={today} isPayday={isPayday} isNew={isNew} />
      <div className="flex flex-col gap-4 duo:grid duo:grid-cols-2 duo:items-start duo:gap-5">
        <div className="flex min-w-0 flex-col gap-4 duo:gap-5">
          <TodayCard profile={profile} today={today} isNew={isNew} />
          {(isHome || isCurrent) && <PlannedNote profile={profile} items={items} entries={nowEntries} cycle={now} today={today} word={waiting ? 'รอบใหม่' : undefined} />}
          {wage ? (
            <>
              {payCheck('ask')}
              <MoneyCard
                key={isHome ? 'now' : 'past'}
                profile={profile}
                cycle={cycle}
                summary={s}
                holidayHours={holidays.reduce((a, e) => a + totalHours(e), 0)}
                holidayPay={holidays.reduce((a, e) => a + entryOtAmount(e, s.rate), 0)}
                payday={{ date: payday, label: paydayText(payday, today).label }}
                today={today}
                isNew={isNew}
                unpaid={cycle.start === waiting?.start}
                backLabel={waiting ? 'กลับไปรอบที่รอเงินเข้า' : 'กลับไปรอบนี้'}
                {...nav}
              />
              {waiting && isHome && <NewCycleCard cycle={now} summary={summarizeCycle(profile, items, nowEntries, now, today)} onOpen={() => view(now.start)} />}
              {payCheck('row')}
              {chart}
            </>
          ) : (
            <HoursCard
              key={isCurrent ? 'now' : 'past'}
              cycle={cycle}
              weeks={weeks}
              workDays={s.workedDays - s.assumedDays}
              otDays={done.filter((e) => totalHours(e) > 0).length}
              today={today}
              daily={s.payType === 'daily'}
              {...nav}
            />
          )}
        </div>
        {duo && (
          <Card className="rounded-[24px] p-[18px]">
            <CalendarView {...month} onMonth={(year, m) => setMonth({ year, month: m })} heading="h2" />
          </Card>
        )}
      </div>
    </div>
  )
}
