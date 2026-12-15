import { useMemo, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { IconChevronLeft, IconChevronRight, IconPlus } from '../components/icons'
import { Card } from '../components/ui'
import { useEntriesQuery, useHistoryLimit, useProfileQuery } from '../data/queries'
import { dayCell, formatYearMonth, monthGrid, parseYearMonth, shiftMonth } from '../domain/calendar'
import { formatDayMonth, formatMonthYear, lastDayOfMonth, makeISO, parts, todayISO, WEEKDAYS_SHORT } from '../domain/dates'
import { cycleFor, paydayFor } from '../domain/pay'
import { RATE_INFO, visibleRates } from '../domain/rates'
import { withDirection } from '../lib/navDirection'
import CalendarDay from '../features/calendar/CalendarDay'

/** ฟีเจอร์ 4: ปฏิทินรายเดือน (?m=2026-12) */
export default function CalendarPage() {
  const today = todayISO()
  const t = parts(today)
  const [params, setParams] = useSearchParams()
  const { year, month } = parseYearMonth(params.get('m')) ?? { year: t.year, month: t.month }
  const maxMonth = shiftMonth(t.year, t.month, 1) // ดูล่วงหน้าได้ 1 เดือน (เผื่อดูวันเงินเข้า)
  const canNext = year * 12 + month < maxMonth.year * 12 + maxMonth.month

  const start = makeISO(year, month, 1)
  const end = makeISO(year, month, lastDayOfMonth(year, month))

  // ข้อมูลจากที่จำไว้: เดือนที่เคยเปิด/โหลดล่วงหน้าแล้ว แสดงทันที
  const profile = useProfileQuery().data ?? null
  const { recordFrom, viewFrom } = useHistoryLimit(profile)
  const canPrev = !viewFrom || start > viewFrom
  const range = useMemo(() => ({ start, end }), [start, end])
  const entries = useEntriesQuery(range).data ?? null

  // ตารางวันที่ไม่ต้องรอข้อมูล: แสดงทันทีขนาดเท่าเดิม แล้วค่อยเติมจุดสี/ป้ายเมื่อข้อมูลมา
  const skeleton = useMemo(() => {
    const ctx = { today, cutoffDates: new Set<string>(), paydays: new Set<string>() }
    return monthGrid(year, month).map((d) => (d ? dayCell(d, undefined, ctx) : null))
  }, [year, month, today])

  const view = useMemo(() => {
    if (!profile || !entries) return null
    const cycle = cycleFor(start, profile.cutoffDay, profile.cutoffOverrides) // รอบที่มีวันที่ 1 ของเดือนนี้
    const payday = paydayFor(cycle, profile.payday)
    // วันเงินเข้าของรอบก่อนอาจตกในเดือนนี้ (เช่น จ่ายวันที่ 5)
    const prev = shiftMonth(year, month, -1)
    const prevPayday = paydayFor(cycleFor(makeISO(prev.year, prev.month, 1), profile.cutoffDay, profile.cutoffOverrides), profile.payday)
    const byDate = new Map(entries.map((e) => [e.workDate, e]))
    const ctx = { today, cutoffDates: new Set([cycle.end]), paydays: new Set([payday, prevPayday]), recordFrom }
    const cells = monthGrid(year, month).map((d) => (d ? dayCell(d, byDate.get(d), ctx) : null))
    // คำอธิบายสี: เรทตามแบบการจ่าย + เรทอื่นที่มีในเดือนนี้
    const used = { hours1: 0, hours15: 0, hours2: 0, hours3: 0 }
    for (const c of cells) {
      if (!c) continue
      if (c.dots.r1) used.hours1 = 1
      if (c.dots.r15) used.hours15 = 1
      if (c.dots.r2) used.hours2 = 1
      if (c.dots.r3) used.hours3 = 1
    }
    return { cycle, payday, cells, rates: visibleRates(profile.payType, used) }
  }, [profile, entries, start, year, month, today, recordFrom])

  const go = (delta: number) => {
    const m = shiftMonth(year, month, delta)
    withDirection(delta > 0 ? 'forward' : 'back', () => setParams({ m: formatYearMonth(m.year, m.month) }))
  }

  const navBtn =
    'flex size-12 items-center justify-center rounded-full btn-tap'

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 flex-col">
          {/* จองพื้นที่ 2 บรรทัดไว้เสมอ หัวหน้าจะได้ไม่ขยับตอนข้อมูลมา */}
          <p className="text-[15px] leading-snug text-ink-muted" aria-busy={!view}>
            {view ? (
              <>
                รอบ {formatDayMonth(view.cycle.start)} – {formatDayMonth(view.cycle.end)}
                <br />
                เงินเข้า {formatDayMonth(view.payday)}
              </>
            ) : (
              <>
                <span className="inline-block h-[1em] w-36 animate-pulse rounded bg-fill align-middle" />
                <br />
                <span className="inline-block h-[1em] w-24 animate-pulse rounded bg-fill align-middle" />
              </>
            )}
          </p>
          <h1 className="text-[26px] leading-snug font-bold">{formatMonthYear(year, month)}</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" aria-label="เดือนก่อน" onClick={() => go(-1)} disabled={!canPrev} className={navBtn}>
            <IconChevronLeft />
          </button>
          <button type="button" aria-label="เดือนถัดไป" onClick={() => go(1)} disabled={!canNext} className={navBtn}>
            <IconChevronRight />
          </button>
        </div>
      </header>

      <div className="flex flex-col gap-4 duo:grid duo:grid-cols-[minmax(0,1fr)_15rem] duo:items-start lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex flex-col gap-4">
      <Card className="rounded-[20px] px-2.5 pt-3.5 pb-3">
        <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[13px] text-ink-muted" aria-hidden="true">
          {WEEKDAYS_SHORT.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5" aria-busy={!view}>
          {(view?.cells ?? skeleton).map((c, i) =>
            c ? (
              <CalendarDay key={c.date} cell={c} href={c.date === today ? '/record' : `/record/${c.date}`} />
            ) : (
              <div key={`blank-${i}`} />
            ),
          )}
        </div>
      </Card>

      <p className="-mt-1.5 px-1 text-[13px] text-ink-muted">วันที่มีกรอบแตะได้ เพื่อดู แก้ไข หรือตั้งเป็นวันลา</p>
      </div>

      <div className="flex flex-col gap-4">
      <Card className="grid grid-cols-2 duo:grid-cols-1 gap-x-3 gap-y-3 rounded-[20px] px-[18px] py-4 text-sm text-ink-3">
        {(view?.rates ?? visibleRates(profile?.payType)).map((k) => (
          <Legend key={k} swatch={<span className={`size-2.5 rounded-full ${RATE_INFO[k].dot}`} />}>
            เรท {RATE_INFO[k].label}
          </Legend>
        ))}
        <Legend swatch={<span className="h-3.5 w-[18px] rounded border border-icon bg-chip" />}>ลา / หยุดยาว</Legend>
        <Legend swatch={<span className="h-3.5 w-[18px] rounded border border-dashed border-icon bg-card" />}>ยังไม่บันทึก</Legend>
        <Legend swatch={<span className="h-3.5 w-[18px] rounded border-2 border-sage-600 bg-sage-25" />}>วันนี้</Legend>
        <Legend swatch={<span className="rounded-md bg-sage-50 px-1 text-[10px] font-semibold text-sage-700">ตัดรอบ</span>}>วันตัดรอบ</Legend>
        <Legend swatch={<span className="rounded-md bg-rate-3-tint px-1 text-[10px] font-semibold text-rate-3-ink">เงินเข้า</span>}>วันเงินเข้า</Legend>
      </Card>

      <Link
        to="/record"
        className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-sage-600 text-[17px] font-semibold text-white"
      >
        <IconPlus />
        บันทึกวันนี้ ({formatDayMonth(today)})
      </Link>
      </div>
      </div>
    </div>
  )
}

function Legend({ swatch, children }: { swatch: ReactNode; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex w-12 shrink-0 justify-center whitespace-nowrap">{swatch}</span>
      {children}
    </span>
  )
}
