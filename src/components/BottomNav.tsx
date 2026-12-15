import type { MouseEvent, ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { todayISO } from '../domain/dates'
import { useRecord } from '../features/record/recordContext'
import { withDirection } from '../lib/navDirection'
import { useIsDuo } from '../lib/useMediaQuery'
import { IconCalendar, IconHome, IconPlus, IconUser } from './icons'

const TABS = [
  { to: '/home', label: 'หน้าหลัก', Icon: IconHome },
  { to: '/calendar', label: 'ปฏิทิน', Icon: IconCalendar },
  { to: '/settings', label: 'ฉัน', Icon: IconUser },
]

/** เมนู: 3 หน้า + ปุ่มลงบันทึก (เปิดแผ่น ไม่เปลี่ยนหน้า) · จอกว้างมีปฏิทินในหน้าหลักแล้ว จึงไม่มีแท็บปฏิทิน */
export default function BottomNav() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const duo = useIsDuo()
  const { open, calendarDay } = useRecord()
  const tabs = TABS.filter((t) => !duo || t.to !== '/calendar')
  const current = TABS.findIndex((t) => pathname.startsWith(t.to))

  /** แท็บทางขวาเลื่อนเข้าจากขวา แท็บทางซ้ายเลื่อนเข้าจากซ้าย */
  const go = (e: MouseEvent<HTMLAnchorElement>, to: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return // เปิดแท็บใหม่ได้ตามปกติ
    e.preventDefault()
    if (pathname === to) return
    withDirection(TABS.findIndex((t) => t.to === to) >= current ? 'forward' : 'back', () => navigate(to))
  }

  const item = 'flex min-h-15 w-full flex-col items-center gap-[3px] text-[13px] leading-[18px]'
  const links = tabs.map(({ to, label, Icon }) => {
    const on = pathname.startsWith(to)
    return (
      <li key={to} className="flex-1 wide:flex-none">
        <Link to={to} onClick={(e) => go(e, to)} aria-current={on ? 'page' : undefined} className={`${item} ${on ? 'font-bold' : 'font-medium text-ink-muted'}`}>
          <Pill className={on ? 'bg-brand-50' : ''}>
            <Icon />
          </Pill>
          {label}
        </Link>
      </li>
    )
  })
  // ปุ่มลงบันทึกอยู่ถัดจากหน้าหลัก
  links.splice(
    1,
    0,
    <li key="record" className="flex-1 wide:flex-none">
      <button type="button" onClick={() => open((pathname === '/calendar' && calendarDay) || todayISO())} className={`${item} font-semibold`}>
        <Pill className="border-[1.5px] border-icon">
          <IconPlus size={22} />
        </Pill>
        ลงบันทึก
      </button>
    </li>,
  )

  return (
    <nav
      aria-label="เมนูหลัก"
      // ชื่อ view-transition ของตัวเอง → ตอนเปลี่ยนหน้าเมนูอยู่บนสุดและนิ่ง ไม่โดนเนื้อหาหน้าทับ (ไม่กระพริบ)
      style={{ viewTransitionName: 'bottom-nav' }}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] wide:inset-y-0 wide:right-auto wide:w-[calc(5.5rem+env(safe-area-inset-left))] wide:overflow-y-auto wide:border-t-0 wide:border-r wide:px-0 wide:pt-6 wide:pl-[env(safe-area-inset-left)]"
    >
      <ul className="mx-auto flex max-w-md wide:flex-col wide:gap-3.5">{links}</ul>
    </nav>
  )
}

function Pill({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`flex h-[34px] w-15 items-center justify-center rounded-full transition-colors duration-200 ${className}`}>{children}</span>
}
