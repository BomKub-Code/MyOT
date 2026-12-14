import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { IconChevronLeft, IconChevronRight, IconPlus } from '../components/icons'
import { Card } from '../components/ui'
import { useRepo } from '../data/useRepo'
import { dayCell, formatYearMonth, monthGrid, parseYearMonth, shiftMonth } from '../domain/calendar'
import { formatDayMonth, formatMonthYear, lastDayOfMonth, makeISO, parts, todayISO, WEEKDAYS_SHORT } from '../domain/dates'
import { cycleFor, paydayFor } from '../domain/pay'
import type { OtEntry, Profile } from '../domain/types'
import { withDirection } from '../lib/navDirection'
import CalendarDay from '../features/calendar/CalendarDay'

/** ฟีเจอร์ 4: ปฏิทินรายเดือน (?m=2026-12) */
export default function CalendarPage() {
  const repo = useRepo()
  const today = todayISO()
  const t = parts(today)
  const [params, setParams] = useSearchParams()
  const { year, month } = parseYearMonth(params.get('m')) ?? { year: t.year, month: t.month }
  const maxMonth = shiftMonth(t.year, t.month, 1) // ดูล่วงหน้าได้ 1 เดือน (เผื่อดูวันเงินเข้า)
  const canNext = year * 12 + month < maxMonth.year * 12 + maxMonth.month

  const start = makeISO(year, month, 1)
  const end = makeISO(year, month, lastDayOfMonth(year, month))

  // เก็บข้อมูลคู่กับเดือนที่โหลด ถ้าเปลี่ยนเดือนแล้วยังไม่ได้ข้อมูลใหม่ จะถือว่ากำลังโหลด
  const [data, setData] = useState<{ start: string; profile: Profile | null; entries: OtEntry[] } | null>(null)
  const profile = data?.start === start ? data.profile : null
  const entries = data?.start === start ? data.entries : null

  useEffect(() => {
    let alive = true
    Promise.all([repo.getProfile(), repo.listEntries(start, end)]).then(([p, es]) => {
      if (alive) setData({ start, profile: p, entries: es })
    })
    return () => {
      alive = false
    }
  }, [repo, start, end])

  // ตารางวันที่ไม่ต้องรอข้อมูล: แสดงทันทีขนาดเท่าเดิม แล้วค่อยเติมจุดสี/ป้ายเมื่อข้อมูลมา
  const skeleton = useMemo(() => {
    const ctx = { today, cutoffDates: new Set<string>(), paydays: new Set<string>() }
    return monthGrid(year, month).map((d) => (d ? dayCell(d, undefined, ctx) : null))
  }, [year, month, today])

  const view = useMemo(() => {
    if (!profile || !entries) return null
    const cycle = cycleFor(start, profile.cutoffDay) // รอบที่สิ้นสุดในเดือนนี้
    const payday = paydayFor(cycle, profile.payday)
    // วันเงินเข้าของรอบก่อนอาจตกในเดือนนี้ (เช่น จ่ายวันที่ 5)
    const prev = shiftMonth(year, month, -1)
    const prevPayday = paydayFor(cycleFor(makeISO(prev.year, prev.month, 1), profile.cutoffDay), profile.payday)
    const byDate = new Map(entries.map((e) => [e.workDate, e]))
    const ctx = { today, cutoffDates: new Set([cycle.end]), paydays: new Set([payday, prevPayday]) }
    const cells = monthGrid(year, month).map((d) => (d ? dayCell(d, byDate.get(d), ctx) : null))
    return { cycle, payday, cells }
  }, [profile, entries, start, year, month, today])

  const go = (delta: number) => {
    const m = shiftMonth(year, month, delta)
    withDirection(delta > 0 ? 'forward' : 'back', () => setParams({ m: formatYearMonth(m.year, m.month) }))
  }

  const navBtn =
    'flex size-12 items-center justify-center rounded-full border border-line bg-card text-ink disabled:opacity-35'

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
                <span className="inline-block h-[1em] w-36 animate-pulse rounded bg-[#ECEAE4] align-middle" />
                <br />
                <span className="inline-block h-[1em] w-24 animate-pulse rounded bg-[#ECEAE4] align-middle" />
              </>
            )}
          </p>
          <h1 className="text-[26px] leading-snug font-bold">{formatMonthYear(year, month)}</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" aria-label="เดือนก่อน" onClick={() => go(-1)} className={navBtn}>
            <IconChevronLeft />
          </button>
          <button type="button" aria-label="เดือนถัดไป" onClick={() => go(1)} disabled={!canNext} className={navBtn}>
            <IconChevronRight />
          </button>
        </div>
      </header>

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

      <p className="-mt-1.5 px-1 text-[13px] text-ink-muted">แตะวันที่เพื่อดู แก้ไข หรือตั้งเป็นวันลา</p>

      <Card className="grid grid-cols-2 gap-x-3 gap-y-3 rounded-[20px] px-[18px] py-4 text-sm text-[#3F4548]">
        <Legend swatch={<span className="size-2.5 rounded-full bg-rate-15" />}>เรท 1.5 เท่า</Legend>
        <Legend swatch={<span className="size-2.5 rounded-full bg-rate-1" />}>เรท 1 เท่า</Legend>
        <Legend swatch={<span className="size-2.5 rounded-full bg-rate-3" />}>เรท 3 เท่า</Legend>
        <Legend swatch={<span className="h-3.5 w-[18px] rounded border border-[#DCDAD4] bg-[#ECEBE7]" />}>ลา / หยุดยาว</Legend>
        <Legend swatch={<span className="h-3.5 w-[18px] rounded border border-dashed border-[#B5AFA3]" />}>ยังไม่บันทึก</Legend>
        <Legend swatch={<span className="h-3.5 w-[18px] rounded border-2 border-sage-600 bg-[#EAF1EC]" />}>วันนี้</Legend>
        <Legend swatch={<span className="rounded-md bg-sage-50 px-1 text-[10px] font-semibold text-sage-700">ตัดรอบ</span>}>วันตัดรอบ</Legend>
        <Legend swatch={<span className="rounded-md bg-[#F4E2D4] px-1 text-[10px] font-semibold text-[#7A4325]">เงินเข้า</span>}>วันเงินเข้า</Legend>
      </Card>

      <Link
        to="/record"
        className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-sage-600 text-[17px] font-semibold text-white"
      >
        <IconPlus />
        บันทึกวันนี้ ({formatDayMonth(today)})
      </Link>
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
