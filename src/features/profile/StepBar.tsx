/** แถบบอกขั้นตอน เช่น "ขั้นที่ 1 จาก 2" */
export default function StepBar({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden="true" className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1.5 rounded-full transition-colors duration-300 ${i < step ? 'bg-sage-600' : 'bg-leave'}`} />
        ))}
      </div>
      <p className="text-sm text-ink-muted">
        ขั้นที่ {step} จาก {total}
      </p>
    </div>
  )
}
