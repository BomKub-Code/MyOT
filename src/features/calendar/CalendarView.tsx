import { useEffect, useMemo, useState } from 'react'
import { IconChevronLeft, IconChevronRight } from '../../components/icons'
import LoadError from '../../components/LoadError'
import { Card, PrimaryButton } from '../../components/ui'
import { useEntriesQuery, useHistoryLimit, useIncomeItemsQuery, useProfileQuery } from '../../data/queries'
import { dayCell, daysText, monthGrid, shiftMonth, type DayCell } from '../../domain/calendar'
import { formatDayMonth, formatMonthYear, formatThaiDate, lastDayOfMonth, makeISO, parts, todayISO, WEEKDAYS_SHORT, type ISODate } from '../../domain/dates'
import { dayText, dayTotal } from '../../domain/dayRecord'
import { cycleFor, defaultStatusFor, formatAmount, lastRecordDate, paydayFor } from '../../domain/pay'
import { hasWage, salaryForDate } from '../../domain/salary'
import type { OtEntry } from '../../domain/types'
import { MASK, useHideAmounts } from '../../lib/useHideAmounts'
import { useRecord } from '../record/recordContext'

type Props = { year: number; month: number; onMonth: (year: number, month: number, delta: number) => void; heading: 'h1' | 'h2' }

/** ปฏิทินเดือน: ช่องเข้มตามชั่วโมง OT · แตะวันเพื่อดูแล้วค่อยกดแก้ ใช้ทั้งแท็บปฏิทินและหน้าหลักบน iPad */
export default function CalendarView({ year, month, onMonth, heading: H }: Props) {
  const today = todayISO()
  const start = makeISO(year, month, 1)
  const end = makeISO(year, month, lastDayOfMonth(year, month))

  const { open, openMany, setCalendarDay } = useRecord()
  const { hidden } = useHideAmounts()
  const profile = useProfileQuery().data ?? null
  const items = useIncomeItemsQuery().data
  const recordTo = profile ? lastRecordDate(profile, today) : undefined
  // ดูล่วงหน้าได้ถึงเดือนสุดท้ายที่ลงได้ อย่างน้อย 1 เดือน (เผื่อดูวันเงินเข้า)
  const monthNo = (d: ISODate) => parts(d).year * 12 + parts(d).month
  const canNext = year * 12 + month < Math.max(monthNo(today) + 1, recordTo ? monthNo(recordTo) : 0)
  const { recordFrom, viewFrom } = useHistoryLimit(profile)
  const canPrev = !viewFrom || start > viewFrom
  const { data, error } = useEntriesQuery({ start, end })
  const entries = data ?? null

  const [picked, setPicked] = useState<ISODate>(today)
  const selected = picked >= start && picked <= end ? picked : null
  // โหมดเลือกหลายวัน: จำข้ามเดือนได้ · ค่า true = วันนั้นลงไว้แล้ว (เตือนว่าจะถูกแทน)
  const [picks, setPicks] = useState<Map<ISODate, boolean> | null>(null)
  useEffect(() => {
    setCalendarDay(selected)
    return () => setCalendarDay(null)
  }, [selected, setCalendarDay])

  // ตารางวันที่ขึ้นทันทีขนาดเท่าเดิม แล้วค่อยเติมสีเมื่อข้อมูลมา
  const { cycle, cells, byDate } = useMemo(() => {
    const byDate = new Map((entries ?? []).map((e) => [e.workDate, e]))
    const cycle = profile && cycleFor(start, profile.cutoffDay, profile.cutoffOverrides) // รอบที่มีวันที่ 1 ของเดือนนี้
    const prev = shiftMonth(year, month, -1)
    const paydays = new Set<ISODate>()
    if (profile && cycle && hasWage(profile)) {
      paydays.add(paydayFor(cycle, profile.payday))
      // เงินของรอบก่อนอาจเข้าในเดือนนี้ (เช่น จ่ายวันที่ 5)
      paydays.add(paydayFor(cycleFor(makeISO(prev.year, prev.month, 1), profile.cutoffDay, profile.cutoffOverrides), profile.payday))
    }
    const ctx = { today, cutoffDates: new Set(cycle ? [cycle.end] : []), paydays, recordFrom, recordTo, workWeek: profile?.workWeek, startedOn: profile?.startedOn }
    return { cycle, byDate, cells: monthGrid(year, month).map((d) => d && dayCell(d, byDate.get(d), ctx)) }
  }, [profile, entries, start, year, month, today, recordFrom, recordTo])

  const cell = cells.find((c): c is DayCell => !!c && c.date === selected)
  const entry = selected ? byDate.get(selected) : undefined
  const money = (e: OtEntry) => {
    const total = profile ? dayTotal(e, { payType: profile.payType, wage: salaryForDate(profile, e.workDate) }, items ?? []) : 0
    return total === 0 ? '' : ` · ${total < 0 ? 'หัก ' : ''}${hidden ? MASK : formatAmount(Math.abs(total))} บาท`
  }
  const status = (c: DayCell): string => {
    if (entry) return (c.kind === 'planned' ? 'ลงล่วงหน้า · ' : '') + dayText(entry, profile?.payType) + money(entry)
    if (c.kind === 'ahead') return 'ยังไม่ถึง ลงล่วงหน้าได้'
    if (c.kind === 'rest') return 'วันหยุด ไม่ต้องลงก็ได้'
    if (profile?.payType === 'daily' && hasWage(profile) && c.date < today) return 'ยังไม่ได้ลง นับเป็นวันทำงานไว้ก่อน'
    return 'ยังไม่ได้ลง'
  }
  const canPick = (c: DayCell) => c.kind !== 'future' && c.kind !== 'before'
  const togglePick = (c: DayCell) =>
    setPicks((old) => {
      const next = new Map(old)
      if (!next.delete(c.date)) next.set(c.date, byDate.has(c.date))
      return next
    })
  // ปุ่มลัดเลือกเฉพาะวันทำงานของเดือนนี้ที่ยังไม่ได้ลง
  const free = cells.filter((c): c is DayCell => !!c && !!entries && canPick(c) && !byDate.has(c.date) && defaultStatusFor(c.date, profile?.workWeek) === 'work')
  const week = profile?.workWeek === 'mon-sat' ? 'จ.–ส.' : 'จ.–ศ.'
  const shortcuts = [
    { label: `${week} ข้างหน้า`, days: free.filter((c) => c.date > today) },
    { label: `${week} ที่ค้าง`, days: free.filter((c) => c.date <= today) },
  ].filter((x) => x.days.length > 0)
  const overwrites = picks ? [...picks.values()].filter(Boolean).length : 0
  const go = (delta: number) => {
    const m = shiftMonth(year, month, delta)
    onMonth(m.year, m.month, delta)
  }
  const navBtn = 'btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-full'

  return (
    <div className="flex flex-col gap-4 tabular-nums">
      <header className="flex items-center gap-2.5">
        <div className="min-w-0 flex-1">
          <H className={`leading-snug font-bold ${H === 'h1' ? 'text-[26px]' : 'text-[22px]'}`}>{formatMonthYear(year, month)}</H>
          <p className="min-h-[1.5em] text-[15px] text-ink-muted">{cycle && `รอบ ${formatDayMonth(cycle.start)} – ${formatDayMonth(cycle.end)}`}</p>
        </div>
        <button type="button" aria-label="เดือนก่อน" onClick={() => go(-1)} disabled={!canPrev} className={navBtn}>
          <IconChevronLeft />
        </button>
        <button type="button" aria-label="เดือนถัดไป" onClick={() => go(1)} disabled={!canNext} className={navBtn}>
          <IconChevronRight />
        </button>
      </header>

      <div>
        <div className="mb-1.5 grid grid-cols-7 text-center text-sm text-ink-muted" aria-hidden="true">
          {WEEKDAYS_SHORT.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5" aria-busy={!entries}>
          {cells.map((c, i) =>
            c ? <Day
                key={c.date}
                cell={c}
                on={!picks && c.date === selected}
                marked={picks?.has(c.date) ?? false}
                disabled={!canPick(c)}
                onPick={() => (!picks ? setPicked(c.date) : entries && togglePick(c))} // ยังโหลดไม่เสร็จ = ไม่รู้ว่าวันไหนลงไว้แล้ว
              /> : <span key={`blank-${i}`} />,
          )}
        </div>
        <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-ink-muted">
          OT น้อย
          {['bg-card', 'bg-heat-1', 'bg-heat-2', 'bg-heat-3'].map((bg) => (
            <span key={bg} aria-hidden="true" className={`size-[18px] rounded-md border border-icon ${bg}`} />
          ))}
          เยอะ
          <span className="ml-auto flex items-center gap-1.5">
            <span aria-hidden="true" className="size-[18px] rounded-md border-[1.5px] border-dashed border-ink-muted" />
            ยังไม่ได้ลง
          </span>
        </p>
      </div>

      {error && <LoadError />}
      {picks && !error && (
        <PickCard
          dates={[...picks.keys()]}
          overwrites={overwrites}
          shortcuts={shortcuts}
          onAdd={(days) => setPicks(new Map([...picks, ...days.map((c): [ISODate, boolean] => [c.date, false])]))}
          onClear={() => setPicks(new Map())}
          onCancel={() => setPicks(null)}
          onNext={() => openMany([...picks.keys()], () => setPicks(null))}
        />
      )}
      {cell && !picks && !error && (
        <Card className="flex items-center gap-3 rounded-[24px] px-[18px] py-4">
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="text-[17px] leading-snug font-bold">{formatThaiDate(cell.date)}</p>
            <p className="text-[15px] break-words text-ink-muted">{status(cell)}</p>
            {entry?.note && <p className="text-sm break-words text-ink-muted">“{entry.note}”</p>}
          </div>
          <button type="button" onClick={() => open(cell.date)} className="btn-tap h-[46px] shrink-0 rounded-[14px] px-4 text-base">
            {entry ? 'แก้ไข' : cell.kind === 'ahead' ? 'ลงล่วงหน้า' : 'ลงบันทึก'}
          </button>
        </Card>
      )}
      {!picks && !error && (
        <button type="button" onClick={() => setPicks(new Map())} className="btn-tap h-[50px] rounded-[14px] text-base">
          ลงหลายวันพร้อมกัน
        </button>
      )}
    </div>
  )
}

type PickCardProps = {
  dates: ISODate[]
  overwrites: number
  shortcuts: { label: string; days: DayCell[] }[]
  onAdd: (days: DayCell[]) => void
  onClear: () => void
  onCancel: () => void
  onNext: () => void
}

function PickCard({ dates, overwrites, shortcuts, onAdd, onClear, onCancel, onNext }: PickCardProps) {
  const chip = 'btn-tap h-[46px] rounded-full px-3.5 text-base'
  return (
    <Card className="animate-rise-in flex flex-col gap-3 rounded-[24px] px-[18px] pt-4 pb-[18px]">
      <div className="flex items-center gap-3">
        <div role="status" className="min-w-0 flex-1">
          <h3 className="text-[19px] leading-snug font-bold">{dates.length > 0 ? `เลือก ${dates.length} วัน` : 'เลือกวันที่เหมือนกัน'}</h3>
          <p className="text-[15px] text-ink-muted">{daysText(dates) || 'แตะวันในปฏิทิน เลื่อนเดือนเลือกเพิ่มได้'}</p>
        </div>
        <button type="button" onClick={onCancel} className="btn-tap h-[46px] shrink-0 rounded-[14px] px-4 text-base">
          ยกเลิก
        </button>
      </div>
      {(shortcuts.length > 0 || dates.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {shortcuts.map((x) => (
            <button key={x.label} type="button" onClick={() => onAdd(x.days)} className={chip}>
              {x.label}
            </button>
          ))}
          {dates.length > 0 && (
            <button type="button" onClick={onClear} className={chip}>
              ล้าง
            </button>
          )}
        </div>
      )}
      {overwrites > 0 && (
        <p role="status" className="rounded-[14px] border-[1.5px] border-danger px-3.5 py-2 text-[15px] text-danger">
          มี {overwrites} วันที่ลงไว้แล้ว ของเดิมจะถูกแทน
        </p>
      )}
      {dates.length > 0 && <PrimaryButton onClick={onNext}>ต่อไป</PrimaryButton>}
    </Card>
  )
}

const HEAT = ['bg-card text-ink', 'bg-heat-1 text-ink', 'bg-heat-2 text-on-heat-2', 'bg-heat-3 text-on-heat-3']

function Day({ cell: c, on, marked, disabled, onPick }: { cell: DayCell; on: boolean; marked: boolean; disabled: boolean; onPick: () => void }) {
  const free = c.kind === 'leave' || c.tag === 'หยุด'
  const fill = marked ? 'bg-act text-on-act' : disabled || c.kind === 'ahead' ? 'text-ink-muted' : c.kind === 'planned' ? 'bg-brand-50 text-ink' : free ? 'bg-brand-50 text-ink-muted' : c.kind === 'rest' ? 'bg-card text-ink-muted' : HEAT[c.heat]
  const line = marked
    ? 'border border-act'
    : on
      ? 'border-[2.5px] border-act'
      : disabled || c.kind === 'ahead'
      ? 'border border-transparent'
      : c.kind === 'planned'
        ? 'border-2 border-dashed border-brand-700'
      : c.kind === 'todo'
        ? 'border-[1.5px] border-dashed border-ink-muted'
        : c.kind === 'rest'
          ? 'border border-line'
          : 'border border-icon'
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={c.label}
      aria-pressed={disabled ? undefined : on || marked}
      onClick={onPick}
      className={`h-13 rounded-[14px] text-base leading-5 transition-colors ${fill} ${line} ${c.kind === 'recorded' || c.kind === 'leave' || c.kind === 'planned' || marked ? 'font-bold' : ''}`}
    >
      {c.day}
      {c.tag && <span className="block text-[11px] leading-[14px] font-semibold whitespace-nowrap">{c.tag}</span>}
    </button>
  )
}
