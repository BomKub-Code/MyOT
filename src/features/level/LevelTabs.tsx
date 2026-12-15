import { Link, useLocation } from 'react-router'
import { IconChevronLeft } from '../../components/icons'

const TABS = [
  { to: '/level', label: 'Level ของฉัน' },
  { to: '/level/rank', label: 'อันดับ' },
]

/** หัวหน้า Level: กลับ + สลับระหว่าง Level กับอันดับ */
export default function LevelTabs() {
  const { pathname } = useLocation()
  return (
    <nav aria-label="Level และอันดับ" className="flex items-center gap-2">
      <Link to="/home" aria-label="กลับหน้าหลัก" className="btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-full">
        <IconChevronLeft />
      </Link>
      {TABS.map((t) => {
        const on = pathname === t.to
        return (
          // replace: กดย้อนกลับของเครื่องแล้วออกจากหน้านี้เลย ไม่วนสองแท็บ
          <Link
            key={t.to}
            to={t.to}
            replace
            aria-current={on ? 'page' : undefined}
            className={`flex h-[46px] flex-1 items-center justify-center rounded-[14px] border-[1.5px] font-semibold ${on ? 'border-brand-600 bg-brand-600 text-white' : 'border-icon bg-card'}`}
          >
            {t.label}
          </Link>
        )
      })}
    </nav>
  )
}
