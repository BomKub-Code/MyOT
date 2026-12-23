import { MONTHS_SHORT, formatMonthYear, type ISODate } from '../../domain/dates'
import { chartScale, shortBaht, type IncomeSplit } from '../../domain/incomeHistory'
import { formatAmount, formatDuration } from '../../domain/pay'
import { MASK, useHideAmounts } from '../../lib/useHideAmounts'

const H = 176 // ความสูงพื้นที่แท่ง (px)
const GAP = 2 // ช่องระหว่างส่วนของแท่ง

/** สามส่วนของแท่ง ล่าง → บน: เงินเดือนคงที่อยู่ล่าง OT ที่ขึ้นลงทุกรอบอยู่บนสุด · สีต่างกันที่ความเข้มด้วย */
const PARTS = [
  { key: 'salary', label: 'เงินเดือน', color: 'bg-heat-3' },
  { key: 'other', label: 'รายได้อื่น', color: 'bg-heat-2' },
  { key: 'ot', label: 'OT', color: 'bg-act' },
] as const

type Props = {
  rows: IncomeSplit[] // เก่า → ใหม่
  selected: ISODate // วันเริ่มของรอบที่หน้าแสดงอยู่
  daily: boolean
  onPick: (start: ISODate) => void
}

/** รายได้หลายรอบเป็นกราฟแท่งซ้อน แตะแท่ง = ดูรอบนั้นทั้งหน้า · ใต้กราฟแยกยอดของรอบที่เลือก */
export default function IncomeChart({ rows, selected, daily, onPick }: Props) {
  const { hidden } = useHideAmounts()
  const money = (n: number) => (hidden ? MASK : formatAmount(n))
  const { top, ticks } = chartScale(Math.max(0, ...rows.map((r) => r.total)))
  const px = (n: number) => (n > 0 ? Math.max(3, (n / top) * H - GAP) : 0)
  const sel = rows.find((r) => r.cycle.start === selected) ?? rows[rows.length - 1]
  const salaryWord = daily ? 'ค่าแรง' : 'เงินเดือน'
  const s = sel.summary
  const hours = s.hours.hours1 + s.hours.hours15 + s.hours.hours2 + s.hours.hours3
  const detail = [
    { ...PARTS[0], label: salaryWord, amount: sel.salary, note: daily ? `${s.paidDays} วัน` : 'ทั้งรอบ' },
    { ...PARTS[2], amount: sel.ot, note: hours > 0 ? formatDuration(hours) : 'ยังไม่มี OT' },
    ...(sel.other > 0 ? [{ ...PARTS[1], amount: sel.other, note: s.items.filter((it) => it.amount > 0).map((it) => it.name).join(' · ') }] : []),
  ]
  const pct = (n: number) => (sel.total > 0 ? Math.round((n / sel.total) * 100) : 0)

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">รายได้ {rows.length} รอบล่าสุด</h2>
        {rows.length > 1 && <span className="text-[13px] text-ink-muted">แตะแท่งเพื่อดูรอบนั้น</span>}
      </div>

      <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-[13px] text-ink-3" aria-label="สีในกราฟ">
        {PARTS.map((p) => (
          <li key={p.key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-3 rounded-[3px] ${p.color}`} />
            {p.key === 'salary' ? salaryWord : p.label}
          </li>
        ))}
      </ul>

      <div className="flex gap-2">
        <div aria-hidden="true" className="-mt-[7px] flex w-8 shrink-0 flex-col justify-between text-right text-[11px] text-ink-muted" style={{ height: H + 14 }}>
          {ticks.map((t) => (
            <span key={t}>{hidden && t > 0 ? '' : shortBaht(t)}</span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="relative flex items-end justify-between gap-2 border-b-[1.5px] border-line-strong" style={{ height: H }}>
            {ticks.slice(0, -1).map((t) => (
              <span key={t} aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-grid" style={{ top: H - (t / top) * H }} />
            ))}
            {rows.map((r, i) => {
              const on = r.cycle.start === sel.cycle.start
              const name = `รอบ${formatMonthYear(r.cycle.year, r.cycle.month)}`
              return (
                <button
                  key={r.cycle.start}
                  type="button"
                  onClick={() => onPick(r.cycle.start)}
                  aria-pressed={on}
                  aria-label={
                    hidden
                      ? name
                      : `${name} รวม ${formatAmount(r.total)} บาท: ${salaryWord} ${formatAmount(r.salary)}, OT ${formatAmount(r.ot)}, รายได้อื่น ${formatAmount(r.other)}`
                  }
                  style={{ animationDelay: `${i * 50}ms` }}
                  className={`animate-grow-up relative flex h-full min-w-0 flex-1 origin-bottom flex-col justify-end gap-[2px] transition-opacity ${on ? '' : 'opacity-45'}`}
                >
                  <span className="block rounded-t-md rounded-b-[2px] bg-act transition-[height] duration-500 ease-out" style={{ height: px(r.ot) }} />
                  <span className="block rounded-[2px] bg-heat-2 transition-[height] duration-500 ease-out" style={{ height: px(r.other) }} />
                  <span className="block rounded-t-[2px] bg-heat-3 transition-[height] duration-500 ease-out" style={{ height: px(r.salary) }} />
                </button>
              )
            })}
          </div>
          <div aria-hidden="true" className="flex justify-between gap-2">
            {rows.map((r) => (
              <span key={r.cycle.start} className={`flex-1 text-center text-[13px] text-ink-3 ${r.cycle.start === sel.cycle.start ? 'font-bold' : ''}`}>
                {MONTHS_SHORT[r.cycle.month - 1]}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-divider pt-3">
        <p className="text-sm font-semibold text-ink-3">รอบ{formatMonthYear(sel.cycle.year, sel.cycle.month)} · แยกตามที่มา</p>
        {detail.map((d) => (
          <div key={d.key} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-[15px]">
              <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-[3px] ${d.color}`} />
              <span className="min-w-0 flex-1">{d.label}</span>
              {!hidden && <span className="text-[13px] text-ink-muted">{pct(d.amount)}%</span>}
              <span className="w-[84px] text-right font-bold">{money(d.amount)}</span>
            </div>
            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-paper">
              <div className={`h-full rounded-full ${d.color}`} style={{ width: hidden ? 0 : `${pct(d.amount)}%` }} />
            </div>
            {d.note && <span className="text-[13px] text-ink-muted">{d.note}</span>}
          </div>
        ))}
      </div>
    </div>
  )
}
