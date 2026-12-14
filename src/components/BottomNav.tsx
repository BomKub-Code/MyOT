import type { MouseEvent } from 'react'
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
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <ul className="mx-auto flex max-w-md">
        {TABS.map(({ to, label, Icon }, i) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              onClick={(e) => go(e, i)}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs transition-colors duration-200 ${
                  isActive ? 'font-semibold text-sage-700' : 'text-ink-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-[30px] w-14 items-center justify-center rounded-full transition-[background-color,transform] duration-200 ease-out ${
                      isActive ? 'scale-100 bg-sage-50' : 'scale-90 bg-transparent'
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
