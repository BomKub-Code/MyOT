// ไอคอนเส้นบางแบบเดียวกับแบบร่าง (stroke 1.6)
type P = { className?: string; size?: number }
const base = (size: number) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
})

export const IconPencil = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><path d="M12 20h8" /><path d="M16 4.5a2 2 0 0 1 3 3L8 18.5l-4 1 1-4z" /></svg>
)
export const IconCalendar = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17" /><path d="M8 3v4" /><path d="M16 3v4" /></svg>
)
export const IconChart = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><path d="M4 20h16" /><path d="M7 16v-5" /><path d="M12 16V6" /><path d="M17 16v-8" /></svg>
)
export const IconSliders = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><path d="M4 7h10" /><path d="M18 7h2" /><circle cx="16" cy="7" r="2" /><path d="M4 17h2" /><path d="M10 17h10" /><circle cx="8" cy="17" r="2" /></svg>
)
export const IconClock = ({ className, size = 32 }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2" /><path d="M9 2h6" /></svg>
)
