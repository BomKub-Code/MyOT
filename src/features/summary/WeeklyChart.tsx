import { formatDayMonth, parts, type ISODate } from '../../domain/dates'
import { formatDuration, inRange, splitHours, type WeekOt } from '../../domain/pay'

const BAR = 48

/** ชั่วโมง OT แต่ละสัปดาห์ในรอบ · สัปดาห์นี้เป็นสีส้ม · ยังไม่มี OT เลย = บอกว่ากราฟจะขึ้นเมื่อไหร่ */
export default function WeeklyChart({ weeks, today }: { weeks: WeekOt[]; today: ISODate }) {
  const max = Math.max(0, ...weeks.map((w) => w.hours ?? 0))
  if (max === 0)
    return (
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="flex h-14 shrink-0 items-end gap-1.5">
          {[18, 34, 26, 52].map((h) => (
            <span key={h} style={{ height: h }} className="w-4 rounded-md border-[1.5px] border-dashed border-icon" />
          ))}
        </span>
        <p className="text-[15px] leading-relaxed text-ink-muted">
          ยังไม่มี OT ในรอบนี้
          <br />
          ลงแล้วแท่งจะขึ้นตรงนี้
        </p>
      </div>
    )
  return (
    <ul className="flex items-end gap-2">
      {weeks.map((w, i) => {
        const now = inRange(today, w.start, w.end)
        const h = w.hours ?? 0
        return (
          <li key={w.start} className="flex-1 text-center text-[13px] leading-[18px]">
            <span className="sr-only">
              {formatDayMonth(w.start)} ถึง {formatDayMonth(w.end)} {w.hours === null ? 'ยังไม่ถึง' : formatDuration(h)}
            </span>
            <span aria-hidden="true" className="block">
              <span className="block font-semibold">{w.hours === null ? '–' : clock(h)}</span>
              <span
                style={{ height: Math.max(4, (h / max) * BAR), animationDelay: `${i * 50}ms` }}
                className={`animate-grow-up mx-auto mt-1 mb-1.5 block w-8 rounded-lg transition-[height] duration-500 ease-out ${now ? 'bg-act' : h > 0 ? 'bg-heat-2' : 'bg-line-strong'}`}
              />
              <span className="text-ink-muted">
                {parts(w.start).day}–{parts(w.end).day}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

const clock = (v: number) => {
  const { h, m } = splitHours(v)
  return m === 0 ? String(h) : `${h}:${String(m).padStart(2, '0')}`
}
