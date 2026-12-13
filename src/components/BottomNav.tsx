import { NavLink } from 'react-router'
import { IconCalendar, IconChart, IconPencil, IconSliders } from './icons'

const TABS = [
  { to: '/record', label: 'บันทึก', Icon: IconPencil },
  { to: '/calendar', label: 'ปฏิทิน', Icon: IconCalendar },
  { to: '/summary', label: 'สรุป', Icon: IconChart },
  { to: '/settings', label: 'ตั้งค่า', Icon: IconSliders },
]

export default function BottomNav() {
  return (
    <nav
      aria-label="เมนูหลัก"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <ul className="mx-auto flex max-w-md">
        {TABS.map(({ to, label, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${
                  isActive ? 'font-semibold text-sage-700' : 'text-ink-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`flex h-[30px] w-14 items-center justify-center rounded-full ${isActive ? 'bg-sage-50' : ''}`}>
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
