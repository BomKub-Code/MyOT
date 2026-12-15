import { Link } from 'react-router'
import { IconChevronLeft } from './icons'

/** หัวหน้าย่อย: ปุ่มกลับวงกลม + ชื่อหน้า */
export default function PageHead({ to, back, title, hint }: { to: string; back: string; title: string; hint?: string }) {
  return (
    <header className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Link to={to} aria-label={back} className="btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-full">
          <IconChevronLeft />
        </Link>
        <h1 className="min-w-0 text-2xl leading-snug font-bold">{title}</h1>
      </div>
      {hint && <p className="text-[15px] leading-relaxed text-ink-muted">{hint}</p>}
    </header>
  )
}
