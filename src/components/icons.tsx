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
export const IconHome = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><path d="M4 11l8-7 8 7" /><path d="M6 9.5V20h12V9.5" /><path d="M10 20v-5.5h4V20" /></svg>
)
export const IconSliders = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><path d="M4 7h10" /><path d="M18 7h2" /><circle cx="16" cy="7" r="2" /><path d="M4 17h2" /><path d="M10 17h10" /><circle cx="8" cy="17" r="2" /></svg>
)
export const IconChevronDown = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><path d="M6 9l6 6 6-6" /></svg>
)
export const IconChevronLeft = ({ className, size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M15 6l-6 6 6 6" /></svg>
)
export const IconMinus = ({ className, size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M5 12h14" /></svg>
)
export const IconPlus = ({ className, size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M5 12h14" /><path d="M12 5v14" /></svg>
)
export const IconWallet = ({ className, size = 20 }: P) => (
  <svg {...base(size)} strokeWidth={2} className={className}><path d="M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h12" /><path d="M16 13h.01" /></svg>
)
export const IconEye = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
)
export const IconEyeOff = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><path d="M3 3l18 18" /><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1" /><path d="M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
)
export const IconTrash = ({ className, size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></svg>
)
export const IconChevronRight = ({ className, size = 20 }: P) => (
  <svg {...base(size)} className={className}><path d="M9 6l6 6-6 6" /></svg>
)
export const IconClose = ({ className, size = 20 }: P) => (
  <svg {...base(size)} strokeWidth={2} className={className}><path d="M6 6l12 12" /><path d="M18 6L6 18" /></svg>
)
export const IconUser = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="8.5" r="4" /><path d="M5 20a7 7 0 0 1 14 0" /></svg>
)
export const IconCheck = ({ className, size = 22 }: P) => (
  <svg {...base(size)} className={className}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
)
