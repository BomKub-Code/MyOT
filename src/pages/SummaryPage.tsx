import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { IconCalendar, IconChevronLeft, IconChevronRight, IconEye, IconEyeOff } from '../components/icons'
import { Card } from '../components/ui'
import { PageSkeleton } from '../components/Skeleton'
import { useEntriesQuery, useIncomeItemsQuery, useProfileQuery } from '../data/queries'
import { addDays, formatDayMonth, formatMonthYear, isISODate, todayISO } from '../domain/dates'
import {
  currentWeekIndex, cycleFor, formatBaht, formatBahtWhole, formatHours, paydayFor, paydayText, summarizeCycle, weeklyOt,
} from '../domain/pay'
import { RATE_INFO, visibleRates } from '../domain/rates'
import { withDirection } from '../lib/navDirection'
import WeeklyChart from '../features/summary/WeeklyChart'
import { MASK, useHideAmounts } from '../lib/useHideAmounts'

/** ฟีเจอร์ 5: สรุปรอบเงินเดือน (?d=วันใดก็ได้ในรอบ) */
export default function SummaryPage() {
  const today = todayISO()
  const [params, setParams] = useSearchParams()
  const d = params.get('d')
  const anchor = isISODate(d ?? undefined) && d! <= today ? d! : today
  const { hidden, toggle } = useHideAmounts()

  // ข้อมูลจากที่จำไว้ (รอบปัจจุบันถูกโหลดไว้ล่วงหน้าตั้งแต่เปิดแอป)
  const profile = useProfileQuery().data
  const items = useIncomeItemsQuery().data
  const range = useMemo(() => (profile ? cycleFor(anchor, profile.cutoffDay) : null), [profile, anchor])
  const entries = useEntriesQuery(range ? { start: range.start, end: range.end } : null).data

  if (!profile || !items || !entries) return <PageSkeleton cards={[196, 250, 236]} />

  const cycle = cycleFor(anchor, profile.cutoffDay)
  const isCurrent = cycle.end >= today
  const s = summarizeCycle(profile, items, entries, cycle, today)
  const payday = paydayFor(cycle, profile.payday)
  const pay = paydayText(payday, today)
  const weeks = weeklyOt(cycle, entries, s.rate, today)
  const money = (n: number) => (hidden ? MASK : formatBahtWhole(n))
  const totalHours = s.hours.hours15 + s.hours.hours1 + s.hours.hours2 + s.hours.hours3
  const share = (n: number) => (s.ot.total > 0 ? (n / s.ot.total) * 100 : 0)
  const cutoffText = profile.cutoffDay ? `ตัดรอบวันที่ ${profile.cutoffDay}` : 'ตัดรอบสิ้นเดือน'
  const payText = profile.payday ? `จ่ายวันที่ ${profile.payday}` : 'จ่ายสิ้นเดือน'

  const goPrev = () => withDirection('back', () => setParams({ d: addDays(cycle.start, -1) }))
  const goNext = () => {
    const next = addDays(cycle.end, 1)
    withDirection('forward', () => {
      if (next >= cycleFor(today, profile.cutoffDay).start) setParams({})
      else setParams({ d: next })
    })
  }

  // เรทตามแบบการจ่าย + เรทอื่นที่มีชั่วโมงในรอบนี้
  const rates = visibleRates(s.payType, s.hours).map((k) => ({
    key: k,
    label: RATE_INFO[k].label,
    color: RATE_INFO[k].dot,
    hours: s.hours[k],
    amount: s.ot[k],
  }))
  const navBtn = 'flex size-12 items-center justify-center rounded-full border border-line bg-card disabled:opacity-35'

  return (
    <div className="animate-rise-in flex flex-col gap-3 tabular-nums">
      <header className="flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 flex-col">
          <p className="text-[15px] text-ink-muted">สรุปรอบเงินเดือน</p>
          <h1 className="text-[26px] leading-snug font-bold">{formatMonthYear(cycle.year, cycle.month)}</h1>
          <p className="text-sm text-ink-muted">
            {formatDayMonth(cycle.start)} – {formatDayMonth(cycle.end)} · {cutoffText} · {payText}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" aria-label="รอบก่อน" onClick={goPrev} className={navBtn}>
            <IconChevronLeft />
          </button>
          <button type="button" aria-label="รอบถัดไป" onClick={goNext} disabled={isCurrent} className={navBtn}>
            <IconChevronRight />
          </button>
        </div>
      </header>

      {/* ยอดรวม */}
      <Card className="flex flex-col gap-0.5 rounded-[20px] py-3.5 pr-2 pl-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-medium text-ink-soft">
            รับสุทธิก่อนภาษี <span className="text-[13px]">(ประมาณ)</span>
          </h2>
          <button
            type="button"
            onClick={toggle}
            aria-pressed={hidden}
            className="flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-sage-600"
          >
            {hidden ? <IconEyeOff /> : <IconEye />}
            {hidden ? 'แสดง' : 'ซ่อน'}
          </button>
        </div>
        <p className="text-[40px] leading-tight font-bold tracking-tight">
          {hidden ? MASK : formatBaht(s.total)} <span className="text-lg font-medium">บาท</span>
        </p>
        <p className="mt-1 text-sm text-ink-muted">
          {s.payType === 'daily' ? 'ค่าแรง' : 'เงินเดือน'}และเงินพิเศษ {money(s.base)} · โอที {money(s.ot.total)}
        </p>
        <p className="mt-2.5 flex h-8 items-center gap-1.5 self-start rounded-full bg-sage-25 px-3 text-sm font-semibold text-sage-700">
          <IconCalendar size={16} />
          เงินเข้า {formatDayMonth(payday)} · {pay.label}
        </p>
      </Card>

      {entries.length === 0 && (
        <Card className="flex flex-col gap-2 rounded-[20px] px-5 py-4">
          <p className="font-semibold">ยังไม่มีบันทึกในรอบนี้</p>
          <p className="text-sm text-ink-muted">ยอดด้านบนยังไม่รวมโอที บันทึกชั่วโมงแล้วยอดจะอัปเดตเอง</p>
          <Link to="/record" className="flex h-11 items-center font-semibold text-sage-700">
            ไปบันทึกวันนี้ →
          </Link>
        </Card>
      )}

      {/* กราฟรายสัปดาห์ */}
      <Card className="rounded-[20px] px-5 py-4">
        <h2 className="mb-2.5 font-semibold">โอทีแต่ละสัปดาห์ในรอบ</h2>
        <WeeklyChart
          key={cycle.start}
          weeks={weeks}
          initialIndex={currentWeekIndex(weeks, today)}
          hidden={hidden}
          mask={MASK}
        />
      </Card>

      {/* แยกตามเรท */}
      <Card className="flex flex-col gap-2.5 rounded-[20px] px-5 py-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">โอทีแยกตามเรท</h2>
          <span className="text-sm text-ink-muted">รวม {formatHours(totalHours)} ชม.</span>
        </div>
        {s.ot.total > 0 && (
          <div
            role="img"
            aria-label={`สัดส่วนเงินโอที: ${rates.map((r) => `${r.label} ${Math.round(share(r.amount))}%`).join(', ')}`}
            className="flex h-3 gap-[3px]"
          >
            {rates.map((r) =>
              r.amount > 0 ? <div key={r.key} style={{ width: `${share(r.amount)}%` }} className={`rounded-md transition-[width] duration-500 ease-out ${r.color}`} /> : null,
            )}
          </div>
        )}
        <div className="flex flex-col">
          {rates.map((r) => (
            <div key={r.key} className="flex h-8 items-center gap-2.5 text-[15px]">
              <span className={`size-2.5 rounded-full ${r.color}`} aria-hidden="true" />
              <span className="w-[72px]">{r.label}</span>
              <span className="flex-1 text-ink-muted">{formatHours(r.hours)} ชม.</span>
              <span className="font-semibold">{money(r.amount)}</span>
            </div>
          ))}
          <div className="mt-1 flex h-10 items-center justify-between border-t border-divider font-bold">
            <span>รวม OT</span>
            <span>{money(s.ot.total)} บาท</span>
          </div>
        </div>
      </Card>

      {/* รายได้ */}
      <Card className="flex flex-col gap-0.5 rounded-[20px] px-5 py-4">
        <h2 className="mb-1 font-semibold">รายได้รอบนี้</h2>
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
        <Row label="ค่าโอที" value={money(s.ot.total)} />
        <div className="mt-0.5 flex h-10 items-center justify-between border-t border-divider font-bold">
          <span>รวม</span>
          <span>{hidden ? MASK : formatBaht(s.total)} บาท</span>
        </div>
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

      <p className="px-1 text-[13px] leading-relaxed text-ink-muted">
        ยอดทั้งหมดเป็นการประมาณ อาจต่างจากสลิปจริงเล็กน้อย จากการปัดเศษหรือวิธีคิดของแต่ละบริษัท
      </p>
    </div>
  )
}

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex h-[30px] items-center justify-between text-[15px]">
      <span>
        {label}
        {note && <span className="text-ink-muted"> · {note}</span>}
      </span>
      <span>{value}</span>
    </div>
  )
}
