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
      className={`h-14 w-full rounded-2xl bg-sage-600 text-lg font-semibold text-white transition active:scale-[0.98] disabled:opacity-60 ${className}`}
    />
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
                : 'border border-[#D9D5CB] bg-card text-ink'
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
