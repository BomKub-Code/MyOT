import { useState } from 'react'
import { formatDayMonth, parts } from '../../domain/dates'
import { formatBahtWhole, type WeekOt } from '../../domain/pay'

type Props = { weeks: WeekOt[]; initialIndex: number; hidden: boolean; mask: string }

const shortRange = (w: WeekOt) => `${parts(w.start).day}–${parts(w.end).day}`
const longRange = (w: WeekOt) =>
  w.start === w.end ? formatDayMonth(w.start) : `${formatDayMonth(w.start)} – ${formatDayMonth(w.end)}`

/** กราฟแท่งโอทีรายสัปดาห์ในรอบ: แท่งที่เลือกสีเข้ม แท่งอื่นจาง สัปดาห์ที่ยังไม่ถึงเป็นเส้นประ */
export default function WeeklyChart({ weeks, initialIndex, hidden, mask }: Props) {
  const [selected, setSelected] = useState(initialIndex)
  const max = Math.max(1, ...weeks.map((w) => w.amount ?? 0))
  const cur = weeks[selected]
  const money = (n: number) => (hidden ? mask : formatBahtWhole(n))

  return (
    <div className="flex flex-col gap-2.5">
      <p aria-live="polite" className="text-sm text-ink-soft">
        {longRange(cur)} ·{' '}
        <span className="text-lg font-bold text-ink tabular-nums">{cur.amount === null ? 'ยังไม่ถึง' : money(cur.amount)}</span>
        {cur.amount !== null && ' บาท'}
      </p>
      <div className="flex h-[120px] items-end gap-1.5 border-b border-[#DCD8CF]">
        {weeks.map((w, i) => {
          const isSel = i === selected
          const future = w.amount === null
          const h = future ? 24 : w.amount === 0 ? 2 : Math.max(4, Math.round((w.amount! / max) * 110))
          const label = `${longRange(w)} ${future ? 'ยังไม่ถึง' : hidden ? 'ยอดซ่อนอยู่' : `โอที ${formatBahtWhole(w.amount!)} บาท`}`
          return (
            <button
              key={w.start}
              type="button"
              aria-label={label}
              aria-pressed={isSel}
              disabled={future}
              onClick={() => setSelected(i)}
              className="flex h-full flex-1 items-end justify-center"
            >
              <span
                style={{ height: h, animationDelay: `${i * 50}ms` }}
                className={`animate-grow-up w-7 rounded-t transition-[height,background-color] duration-300 ease-out ${
                  future ? 'border border-b-0 border-dashed border-[#C9C4B9]' : isSel ? 'bg-sage-600' : 'bg-[#B7CBBE]'
                }`}
              />
            </button>
          )
        })}
      </div>
      <div className="flex gap-1.5" aria-hidden="true">
        {weeks.map((w, i) => (
          <span key={w.start} className={`flex-1 text-center text-xs ${i === selected ? 'font-bold text-ink' : 'text-ink-muted'}`}>
            {shortRange(w)}
          </span>
        ))}
      </div>
      <p className="text-xs text-ink-muted">ช่วงที่ยังไม่ถึงเป็นเส้นประ · แตะแท่งเพื่อดูยอด</p>
    </div>
  )
}
