import { Link } from 'react-router'
import type { DayCell } from '../../domain/calendar'

const TAG_STYLE: Record<NonNullable<DayCell['tag']>, string> = {
  ลา: 'bg-leave text-ink-2',
  ตัดรอบ: 'bg-sage-50 text-sage-700',
  เงินเข้า: 'bg-rate-3-tint text-rate-3-ink',
}

function cellStyle(c: DayCell): string {
  if (c.isToday) return 'border-2 border-sage-600 bg-sage-25 font-bold text-sage-700'
  switch (c.kind) {
    case 'recorded':
      return 'border border-icon bg-card font-medium text-ink'
    case 'leave':
      return 'border border-icon bg-chip text-ink-2'
    case 'todo':
      return 'border border-dashed border-icon bg-card text-ink'
    case 'rest':
      return 'border border-line-strong bg-card text-ink-soft'
    case 'future':
    case 'before':
      return 'border border-transparent text-icon'
  }
}

export default function CalendarDay({ cell, href }: { cell: DayCell; href: string }) {
  const body = (
    <>
      <span>{cell.day}</span>
      {cell.tag ? (
        <span className={`animate-fade-in rounded-md px-0.5 text-[10px] leading-4 whitespace-nowrap font-semibold ${TAG_STYLE[cell.tag]}`}>{cell.tag}</span>
      ) : (
        <span className="animate-fade-in flex h-[7px] gap-[3px]" aria-hidden="true">
          {cell.dots.r1 && <span className="size-[7px] rounded-full bg-rate-1" />}
          {cell.dots.r15 && <span className="size-[7px] rounded-full bg-rate-15" />}
          {cell.dots.r2 && <span className="size-[7px] rounded-full bg-rate-2" />}
          {cell.dots.r3 && <span className="size-[7px] rounded-full bg-rate-3" />}
        </span>
      )}
    </>
  )
  const cls = `flex h-[54px] pad:h-[76px] pad:pt-3 pad:text-[17px] flex-col items-center gap-1 rounded-xl pt-1.5 text-[15px] ${cellStyle(cell)}`

  if (cell.kind === 'future' || cell.kind === 'before') {
    return (
      <div className={cls} aria-label={cell.label}>
        {body}
      </div>
    )
  }
  return (
    <Link to={href} aria-label={cell.label} className={`${cls} transition active:scale-95`}>
      {body}
    </Link>
  )
}
