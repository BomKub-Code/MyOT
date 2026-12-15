import type { CSSProperties, MouseEvent } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { withDirection } from '../lib/navDirection'
import { IconCalendar, IconChart, IconPencil, IconSliders } from './icons'

const TABS = [
  { to: '/record', label: 'บันทึก', Icon: IconPencil },
  { to: '/calendar', label: 'ปฏิทิน', Icon: IconCalendar },
  { to: '/summary', label: 'สรุป', Icon: IconChart },
  { to: '/settings', label: 'ตั้งค่า', Icon: IconSliders },
]

export default function BottomNav() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const current = TABS.findIndex((t) => pathname.startsWith(t.to))

  /** แท็บทางขวาเลื่อนเข้าจากขวา แท็บทางซ้ายเลื่อนเข้าจากซ้าย */
  const go = (e: MouseEvent<HTMLAnchorElement>, index: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return // เปิดแท็บใหม่ได้ตามปกติ
    e.preventDefault()
    if (index === current && pathname === TABS[index].to) return
    withDirection(index >= current ? 'forward' : 'back', () => navigate(TABS[index].to))
  }

  return (
    <nav
      aria-label="เมนูหลัก"
      // ชื่อ view-transition ของตัวเอง → ตอนเปลี่ยนหน้าเมนูล่างอยู่บนสุดและนิ่ง ไม่โดนเนื้อหาหน้าทับ (ไม่กระพริบ)
      style={{ viewTransitionName: 'bottom-nav' }}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] wide:inset-y-0 wide:right-auto wide:w-[calc(5.5rem+env(safe-area-inset-left))] wide:overflow-y-auto wide:border-t-0 wide:border-r wide:px-0 wide:pt-5 wide:pl-[env(safe-area-inset-left)]"
    >
      <ul className="relative mx-auto flex max-w-md wide:flex-col wide:gap-0">
        {/* แถบไฮไลต์อันเดียว เลื่อนไปหาแท็บที่เลือก (จอกว้างเลื่อนแนวตั้ง) */}
        <li
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 flex h-14 w-1/4 translate-x-[calc(var(--tab)*100%)] justify-center pt-[5px] transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] wide:h-16 wide:w-full wide:translate-x-0 wide:translate-y-[calc(var(--tab)*100%)]"
          style={{ '--tab': Math.max(current, 0), opacity: current < 0 ? 0 : 1 } as CSSProperties}
        >
          <span className="h-[30px] w-14 rounded-full bg-sage-50" />
        </li>
        {TABS.map(({ to, label, Icon }, i) => (
          <li key={to} className="relative flex-1 wide:h-16 wide:flex-none">
            <NavLink
              to={to}
              onClick={(e) => go(e, i)}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-start gap-0.5 pt-[5px] text-xs transition-colors duration-200 ${
                  isActive ? 'font-semibold text-sage-700' : 'text-ink-2'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-[30px] w-14 items-center justify-center transition-transform duration-300 ease-out ${
                      isActive ? 'scale-105' : 'scale-100'
                    }`}
                  >
                    <Icon />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
