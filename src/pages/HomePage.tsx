import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { IconChevronLeft, IconChevronRight, IconEye, IconEyeOff } from '../components/icons'
import { Card } from '../components/ui'
import { PageSkeleton } from '../components/Skeleton'
import { useDataActions, useEntriesQuery, useHistoryLimit, useIncomeItemsQuery, useProfileQuery } from '../data/queries'
import { addDays, formatDayMonth, formatMonthYear, formatThaiDate, isISODate, parts, todayISO, type ISODate } from '../domain/dates'
import {
  currentWeekIndex, defaultCycleEnd, formatBaht, formatBahtWhole, formatDuration, paydayFor, paydayText, profileCycleFor,
  setCutoffOverride, summarizeCycle, weeklyOt,
} from '../domain/pay'
import { RATE_INFO, visibleRates } from '../domain/rates'
import { greeting } from '../domain/home'
import LevelCard from '../features/home/LevelCard'
import RecentCard from '../features/home/RecentCard'
import TodayCard from '../features/home/TodayCard'
import CutoffSheet from '../features/summary/CutoffSheet'
import WeeklyChart from '../features/summary/WeeklyChart'
import { MASK, useHideAmounts } from '../lib/useHideAmounts'

/** หน้าหลัก: วันนี้ต้องทำอะไร + เงินรอบนี้มาจากไหน (?d=วันใดก็ได้ในรอบ เพื่อดูรอบเก่า) */
export default function HomePage() {
  const today = todayISO()
  const [params, setParams] = useSearchParams()
  const d = params.get('d')
  const { hidden, toggle } = useHideAmounts()
  const { saveProfile } = useDataActions()
  const [hello] = useState(() => greeting(new Date().getHours()))
  const [editingCutoff, setEditingCutoff] = useState(false)

  // ข้อมูลจากที่จำไว้ (รอบปัจจุบันถูกโหลดไว้ล่วงหน้าตั้งแต่เปิดแอป)
  const profile = useProfileQuery().data
  const { viewFrom } = useHistoryLimit(profile)
  const asked = isISODate(d ?? undefined) && d! <= today ? d! : today
  const anchor = viewFrom && asked < viewFrom ? viewFrom : asked // ไม่ย้อนไปก่อนรอบที่เริ่มใช้แอป
  const items = useIncomeItemsQuery().data
  const range = useMemo(() => (profile ? profileCycleFor(profile, anchor) : null), [profile, anchor])
  const entries = useEntriesQuery(range ? { start: range.start, end: range.end } : null).data

  if (!profile || !items || !entries) return <PageSkeleton cards={[150, 400, 240, 230]} />

  const cycle = profileCycleFor(profile, anchor)
  const isCurrent = cycle.end >= today
  const isFirst = viewFrom !== null && cycle.start <= viewFrom
  const s = summarizeCycle(profile, items, entries, cycle, today)
  const payday = paydayFor(cycle, profile.payday)
  const pay = paydayText(payday, today)
  const weeks = weeklyOt(cycle, entries, s.rate, today)
  const money = (n: number) => (hidden ? MASK : formatBahtWhole(n))
  const totalHours = s.hours.hours15 + s.hours.hours1 + s.hours.hours2 + s.hours.hours3
  const cutoffMoved = cycle.end !== defaultCycleEnd(cycle.year, cycle.month, profile.cutoffDay)
  const cutoffText = cutoffMoved
    ? `ตัดรอบวันที่ ${parts(cycle.end).day} (เลื่อนเฉพาะรอบนี้)`
    : profile.cutoffDay
      ? `ตัดรอบวันที่ ${profile.cutoffDay}`
      : 'ตัดรอบสิ้นเดือน'

  const saveCutoff = async (end: ISODate | null) => {
    const edited = cycle
    const next = setCutoffOverride(profile, edited.year, edited.month, end)
    await saveProfile(next)
    // อยู่ที่รอบที่เพิ่งแก้ต่อ (ถ้าเลื่อนวันตัดมาก่อนวันนี้ รอบนี้จะกลายเป็นรอบที่ผ่านแล้ว)
    const newEnd = profileCycleFor(next, edited.start).end
    setParams(today >= edited.start && today <= newEnd ? {} : { d: edited.start })
  }

  const goPrev = () => setParams({ d: addDays(cycle.start, -1) })
  const goNext = () => {
    const next = addDays(cycle.end, 1)
    setParams(next >= profileCycleFor(profile, today).start ? {} : { d: next })
  }

  // เฉพาะเรทที่มีชั่วโมงในรอบนี้
  const rates = visibleRates(s.payType, s.hours).filter((k) => s.hours[k] > 0).map((k) => ({
    key: k,
    label: RATE_INFO[k].label,
    color: RATE_INFO[k].dot,
    hours: s.hours[k],
    amount: s.ot[k],
  }))
  const navBtn = 'flex size-12 items-center justify-center rounded-full btn-tap'

  return (
    <div className="animate-rise-in flex flex-col gap-3 tabular-nums">
      <header className="px-1">
        <p className="text-[15px] text-ink-muted">{formatThaiDate(today)}</p>
        <h1 className="text-[26px] leading-snug font-bold break-words">
          {hello} คุณ{profile.displayName}
        </h1>
      </header>

      <div className="flex flex-col gap-3 duo:grid duo:grid-cols-2 duo:items-start duo:gap-4">
        <div className="flex min-w-0 flex-col gap-3 duo:gap-4">
          <TodayCard profile={profile} today={today} hidden={hidden} />

          {/* เงินของรอบ และที่มา */}
          <Card className="rounded-[20px] px-[18px] py-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl leading-snug font-bold">{formatMonthYear(cycle.year, cycle.month)}</h2>
              <div className="flex shrink-0 gap-2">
                <button type="button" aria-label="รอบก่อน" onClick={goPrev} disabled={isFirst} className={navBtn}>
                  <IconChevronLeft />
                </button>
                <button type="button" aria-label="รอบถัดไป" onClick={goNext} disabled={isCurrent} className={navBtn}>
                  <IconChevronRight />
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditingCutoff(true)}
              aria-label={`${formatDayMonth(cycle.start)} ถึง ${formatDayMonth(cycle.end)} ${cutoffText} แตะเพื่อเปลี่ยนวันตัดรอบของรอบนี้`}
              className="btn-tap mt-2 flex min-h-11 items-center gap-2 rounded-xl px-3 py-1.5 text-left text-sm"
            >
              <span>
                {formatDayMonth(cycle.start)} – {formatDayMonth(cycle.end)} · {cutoffText}
              </span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
                <path d="M16 4.5a2 2 0 0 1 3 3L8 18.5l-4 1 1-4z" />
              </svg>
            </button>

            <div className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] text-ink-soft">
                  รับก่อนหักภาษี <span className="text-[13px]">(ประมาณ)</span>
                </p>
                <p className="text-[34px] leading-tight font-bold tracking-tight">
                  {hidden ? MASK : formatBaht(s.total)} <span className="text-[17px] font-medium">บาท</span>
                </p>
                <p className="mt-1 text-[15px] text-ink-2">
                  เงินเข้า {formatDayMonth(payday)} · {pay.label}
                </p>
              </div>
              <button
                type="button"
                onClick={toggle}
                aria-label={hidden ? 'แสดงยอดเงิน' : 'ซ่อนยอดเงิน'}
                aria-pressed={hidden}
                className="btn-tap flex size-12 shrink-0 items-center justify-center rounded-full"
              >
                {hidden ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>

        {s.payType === 'daily' ? (
          <Row label="ค่าแรงรายวัน" note={`${s.paidDays} วัน`} value={money(s.salary)} />
        ) : (
          <Row label="เงินเดือน" value={money(s.salary)} />
        )}
        {s.items.map((it) => (
          <Row
            key={it.id}
            label={it.name}
            note={it.perDay ? `${it.days} วัน` : undefined}
            value={money(it.amount)}
          />
        ))}
        <Row label="ค่าโอที" note={totalHours > 0 ? formatDuration(totalHours) : undefined} value={money(s.ot.total)} />
        {rates.map((r) => (
          <div key={r.key} className="flex min-h-8 items-center gap-2.5 pl-2 text-[15px] text-ink-2">
            <span className={`size-2 rounded-full ${r.color}`} aria-hidden="true" />
            <span className="flex-1">
              {r.label} · {formatDuration(r.hours)}
            </span>
            <span>{money(r.amount)}</span>
          </div>
        ))}
        {s.payType === 'daily' && profile.startedOn && profile.startedOn > cycle.start && profile.startedOn <= cycle.end && (
          <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
            เริ่มนับค่าแรงให้ตั้งแต่ {formatDayMonth(profile.startedOn)} (วันที่เริ่มใช้แอป) ก่อนหน้านั้นนับเฉพาะวันที่คุณบันทึกเอง
          </p>
        )}
        {s.assumedDays > 0 && (
          <p className="mt-2 rounded-xl bg-sage-25 px-3 py-2 text-[13px] leading-relaxed text-ink-2">
            รวมวัน{profile.workWeek === 'mon-sat' ? 'จันทร์–เสาร์' : 'จันทร์–ศุกร์'}ที่ยังไม่ได้บันทึก {s.assumedDays} วัน นับเป็นวันทำงาน
            ถ้าวันไหนไม่ได้ไป ให้ตั้งเป็นวันหยุดหรือลาใน{' '}
            <Link to="/calendar" className="font-semibold text-sage-700 underline underline-offset-2">
              ปฏิทิน
            </Link>
          </p>
        )}
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-3 duo:gap-4">
          <RecentCard profile={profile} today={today} />
          <LevelCard today={today} />

          <Card className="rounded-[20px] px-[18px] py-4">
            <h2 className="mb-2.5 text-[17px] font-semibold">โอทีแต่ละสัปดาห์ในรอบ</h2>
            <WeeklyChart
              key={cycle.start}
              weeks={weeks}
              initialIndex={currentWeekIndex(weeks, today)}
              hidden={hidden}
              mask={MASK}
            />
          </Card>
        </div>
      </div>

      {editingCutoff && (
        <CutoffSheet cycle={cycle} cutoffDay={profile.cutoffDay} onSave={saveCutoff} onClose={() => setEditingCutoff(false)} />
      )}

      <p className="px-1 text-[13px] leading-relaxed text-ink-muted">
        ยอดทั้งหมดเป็นการประมาณ อาจต่างจากสลิปจริงเล็กน้อย จากการปัดเศษหรือวิธีคิดของแต่ละบริษัท
      </p>
    </div>
  )
}

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 border-t border-divider">
      <span className="min-w-0 break-words">
        {label}
        {note && <span className="text-ink-muted"> · {note}</span>}
      </span>
      <span className="shrink-0 font-semibold">{value}</span>
    </div>
  )
}
