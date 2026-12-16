import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** การ์ดพื้นขาวนวล ขอบจาง มุมมน */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[18px] border border-line bg-card ${className}`}>{children}</div>
}

export function PrimaryButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`flex h-14 w-full items-center justify-center gap-2.5 rounded-[18px] bg-act text-lg font-bold text-on-act transition active:scale-[0.98] disabled:active:scale-100 disabled:not-aria-busy:bg-fill disabled:not-aria-busy:text-icon aria-busy:opacity-75 ${className}`}
    />
  )
}

/** วงหมุนระหว่างรอ (ใช้บนปุ่มสีหลัก) */
export function Spinner() {
  return <span aria-hidden="true" className="size-[18px] shrink-0 animate-spin rounded-full border-[2.5px] border-current/30 border-t-current" />
}

/** เครื่องหมายถูกที่วาดเส้นตอนขึ้น (หลังบันทึกสำเร็จ) */
export function DrawnCheck() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" className="animate-draw" />
    </svg>
  )
}

type Choice<T extends string> = { value: T; label: string }

/** ปุ่มเลือกแบบแบ่งช่อง (แสดงเป็นปุ่มกด 44px ขึ้นไป) */
export function ChoiceButtons<T extends string>({
  label, options, value, onChange,
}: { label: string; options: Choice<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-1 gap-2">
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className="btn-option h-[50px] min-w-0 flex-1 rounded-[14px] font-semibold"
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** สวิตช์เปิด/ปิด */
export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="flex h-[46px] w-14 shrink-0 items-center">
      <span className={`flex h-8 w-full items-center rounded-full border-[1.5px] px-[3px] transition-colors ${checked ? 'border-brand-600 bg-brand-600' : 'border-icon bg-card'}`}>
        <span className={`size-6 rounded-full transition-transform ${checked ? 'translate-x-[23px] bg-white' : 'bg-icon'}`} />
      </span>
    </button>
  )
}

export function IconButton({ label, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`flex size-11 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-danger bg-card text-danger ${className}`}
    />
  )
}

/** แถบเลือกแบบเม็ดยา (เช่น วันทำงาน / วันหยุด / ลา) */
export function Segmented<T extends string>({
  label, options, value, onChange, grid = false,
}: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; grid?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className={`${grid ? 'grid grid-cols-2' : 'flex'} gap-2`}>
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className="btn-option h-[50px] min-w-0 flex-1 rounded-[14px] px-1 text-base font-semibold"
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
