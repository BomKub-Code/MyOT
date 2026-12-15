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
      className={`flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-sage-600 text-lg font-semibold text-white transition active:scale-[0.98] disabled:opacity-60 ${className}`}
    />
  )
}

/** วงหมุนระหว่างรอ (ใช้บนปุ่มสีหลัก) */
export function Spinner() {
  return <span aria-hidden="true" className="size-[18px] shrink-0 animate-spin rounded-full border-[2.5px] border-white/40 border-t-white" />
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
            className={`h-11 flex-1 rounded-xl text-[15px] ${
              selected
                ? 'border-[1.5px] border-sage-600 bg-sage-50 font-bold text-sage-700'
                : 'border border-field-line bg-card text-ink'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function IconButton({ label, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-ink-muted ${className}`}
    />
  )
}

/** แถบเลือกแบบเม็ดยา (เช่น วันทำงาน / วันหยุด / ลา) */
export function Segmented<T extends string>({
  label, options, value, onChange, grid = false,
}: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; grid?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className={`${grid ? 'grid grid-cols-2' : 'flex'} gap-1 rounded-2xl bg-fill p-1`}>
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={`h-11 flex-1 rounded-xl text-[15px] transition ${
              selected ? 'bg-card font-bold text-sage-700 shadow-[0_1px_2px_rgba(47,52,55,0.1)]' : 'text-ink-2'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
