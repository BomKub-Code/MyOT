import type { SelectHTMLAttributes } from 'react'

/** ดรอปดาวน์ของเครื่อง แต่หน้าตาเข้ากับแอป (ลูกศรไม่ติดขอบ) */
export default function Select({ className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative block min-w-0">
      <select
        {...props}
        className={`h-[54px] w-full appearance-none rounded-2xl border-[1.5px] border-icon bg-card pr-[34px] pl-5 text-base font-medium outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-600/30 ${className}`}
      >
        {children}
      </select>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 -mt-2 text-ink-muted">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  )
}
