import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import LoadError from '../components/LoadError'
import { PageSkeleton } from '../components/Skeleton'
import { Card } from '../components/ui'
import { useDataActions, useEntriesQuery, useHistoryLimit, useIncomeItemsQuery, useProfileQuery } from '../data/queries'
import { addDays, isISODate, parts, todayISO, type ISODate } from '../domain/dates'
import { kindOf, plannedOf } from '../domain/dayRecord'
import { entryOtAmount, inRange, paydayFor, paydayText, profileCycleFor, setCutoffOverride, summarizeCycle, totalHours, weeklyOt } from '../domain/pay'
import { hasWage } from '../domain/salary'
import CalendarView from '../features/calendar/CalendarView'
import HomeHeader from '../features/home/HomeHeader'
import HoursCard from '../features/home/HoursCard'
import MoneyCard from '../features/home/MoneyCard'
import PlannedNote from '../features/home/PlannedNote'
import TodayCard from '../features/home/TodayCard'
import { useLevelQuery } from '../features/level/useLevel'
import CutoffSheet from '../features/summary/CutoffSheet'
import WeeklyChart from '../features/summary/WeeklyChart'
import { useIsDuo } from '../lib/useMediaQuery'

/** หน้าหลัก: วันนี้ต้องทำอะไร → รอบนี้ได้เท่าไหร่ → สัปดาห์ไหนหนัก (?d=วันใดก็ได้ในรอบ เพื่อดูรอบเก่า) */
export default function HomePage() {
  const today = todayISO()
  const [params, setParams] = useSearchParams()
  const d = params.get('d')
  const duo = useIsDuo()
  const { saveProfile } = useDataActions()
  const [editingCutoff, setEditingCutoff] = useState(false)
  const t = parts(today)
  const [month, setMonth] = useState({ year: t.year, month: t.month })

  // ข้อมูลจากที่จำไว้ (รอบปัจจุบันถูกโหลดไว้ล่วงหน้าตั้งแต่เปิดแอป)
  const profile = useProfileQuery().data
  const { level, error: levelError } = useLevelQuery()
  const { viewFrom } = useHistoryLimit(profile)
  const asked = isISODate(d ?? undefined) && d! <= today ? d! : today
  const anchor = viewFrom && asked < viewFrom ? viewFrom : asked // ไม่ย้อนไปก่อนรอบที่เริ่มใช้แอป
  const { data: items, error: itemsError } = useIncomeItemsQuery()
  const range = useMemo(() => (profile ? profileCycleFor(profile, anchor) : null), [profile, anchor])
  const { data: entries, error: entriesError } = useEntriesQuery(range ? { start: range.start, end: range.end } : null)

  if (levelError || itemsError || entriesError) return <LoadError />
  if (!profile || !items || !entries || !level) return <PageSkeleton cards={[170, 260, 180]} />

  const cycle = profileCycleFor(profile, anchor)
  const isCurrent = cycle.end >= today
  const isFirst = viewFrom !== null && cycle.start <= viewFrom
  const s = summarizeCycle(profile, items, entries, cycle, today)
  const payday = paydayFor(cycle, profile.payday)
  const done = entries.filter((e) => inRange(e.workDate, cycle.start, cycle.end) && e.workDate <= today) // วันที่ลงล่วงหน้ายังไม่นับ
  const planned = plannedOf(entries.filter((e) => e.workDate <= cycle.end), today, { payType: s.payType, wage: s.wage }, items)
  const holidays = done.filter((e) => kindOf(e, s.payType) === 'holiday')
  const isNew = !level.hasEntries
  // เงินออกวันนี้ได้ทั้งของรอบนี้ (จ่ายวันสิ้นรอบ) และรอบก่อน (จ่ายหลังตัดรอบ)
  const now = profileCycleFor(profile, today)
  const wage = hasWage(profile) // ยังไม่ใส่เงินเดือน = ไม่มีเรื่องเงินทั้งหน้า
  const isPayday = wage && [now, profileCycleFor(profile, addDays(now.start, -1))].some((c) => paydayFor(c, profile.payday) === today)

  const view = (date: ISODate | null) => setParams(date ? { d: date } : {}, { preventScrollReset: true })
  const saveCutoff = async (end: ISODate | null) => {
    const next = setCutoffOverride(profile, cycle.year, cycle.month, end)
    await saveProfile(next)
    // อยู่ที่รอบที่เพิ่งแก้ต่อ (ถ้าเลื่อนวันตัดมาก่อนวันนี้ รอบนี้จะกลายเป็นรอบที่ผ่านแล้ว)
    const newEnd = profileCycleFor(next, cycle.start).end
    view(today >= cycle.start && today <= newEnd ? null : cycle.start)
  }
  const goNext = () => {
    const next = addDays(cycle.end, 1)
    view(next >= now.start ? null : next)
  }

  const weeks = weeklyOt(cycle, entries, today)
  const nav = {
    onPrev: isFirst ? null : () => view(addDays(cycle.start, -1)),
    onNext: isCurrent ? null : goNext,
    onToday: isCurrent ? null : () => view(null),
    onCutoff: () => setEditingCutoff(true),
  }
  const chart = (
    <Card className="rounded-[24px] px-5 py-[18px]">
      <h2 className="mb-3 text-base font-semibold">OT แต่ละสัปดาห์</h2>
      <WeeklyChart key={cycle.start} weeks={weeks} today={today} />
    </Card>
  )

  return (
    <div className="flex flex-col gap-4 tabular-nums duo:gap-5">
      <HomeHeader name={profile.displayName ?? ''} level={level} today={today} isPayday={isPayday} isNew={isNew} />
      <div className="flex flex-col gap-4 duo:grid duo:grid-cols-2 duo:items-start duo:gap-5">
        <div className="flex min-w-0 flex-col gap-4 duo:gap-5">
          <TodayCard profile={profile} today={today} isNew={isNew} />
          {planned && <PlannedNote {...planned} showMoney={wage} />}
          {wage ? (
            <>
              <MoneyCard
                key={isCurrent ? 'now' : 'past'}
                profile={profile}
                cycle={cycle}
                summary={s}
                holidayHours={holidays.reduce((a, e) => a + totalHours(e), 0)}
                holidayPay={holidays.reduce((a, e) => a + entryOtAmount(e, s.rate), 0)}
                payday={{ date: payday, label: paydayText(payday, today).label }}
                today={today}
                isNew={isNew}
                {...nav}
              />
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
      {editingCutoff && (
        <CutoffSheet cycle={cycle} cutoffDay={profile.cutoffDay} onSave={saveCutoff} onClose={() => setEditingCutoff(false)} />
      )}
    </div>
  )
}
