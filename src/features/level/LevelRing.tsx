import type { ReactNode } from 'react'

/** วงแหวนความคืบหน้ารอบรูปโปรไฟล์ (ตกแต่ง ตัวเลขบอกเป็นข้อความอยู่แล้ว) */
export default function LevelRing({ size, stroke, color, progress, children }: { size: number; stroke: number; color: string; progress: number; children: ReactNode }) {
  const r = (size - stroke) / 2
  const length = 2 * Math.PI * r
  return (
    <span aria-hidden="true" className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-fill" />
        {progress > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${length * progress} ${length}`}
            className="transition-[stroke-dasharray] duration-500 ease-out"
          />
        )}
      </svg>
      {children}
    </span>
  )
}

export function LevelBadge({ level, color, className = '' }: { level: number; color: string; className?: string }) {
  return (
    <span style={{ background: color }} className={`font-bold whitespace-nowrap text-white ${className}`}>
      Lv.{level}
    </span>
  )
}
