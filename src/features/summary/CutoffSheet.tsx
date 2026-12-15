import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { NetworkError } from '../../data/errors'
import { PrimaryButton } from '../../components/ui'
import { addDays, formatDayMonth, formatMonthYear, parts, type ISODate } from '../../domain/dates'
import { cutoffChoices, defaultCycleEnd, type PayCycle } from '../../domain/pay'

type Props = {
  cycle: PayCycle
  cutoffDay: number | null
  onSave: (end: ISODate | null) => Promise<void>
  onClose: () => void
}

/**
 * แผ่นเลือกวันตัดรอบของรอบเดียว (เลื่อนเฉพาะเดือนนี้)
 * เลือกจากปุ่มวันที่รอบ ๆ วันตัดปกติ แล้วบอกผลทันทีว่ารอบหน้าจะเริ่มวันไหน
 */
export default function CutoffSheet({ cycle, cutoffDay, onSave, onClose }: Props) {
  const normal = defaultCycleEnd(cycle.year, cycle.month, cutoffDay)
  const choices = cutoffChoices(cycle.year, cycle.month, cutoffDay)
  const [picked, setPicked] = useState<ISODate>(cycle.end)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const selectedRef = useRef<HTMLButtonElement>(null)

  // ปิดแบบเลื่อนลง (0.18 วิ เร็วกว่าตอนเปิด) แล้วค่อยเอาออกจากหน้า
  const requestClose = () => {
    if (closing) return
    setClosing(true)
    setTimeout(onClose, 180)
  }
  const closeRef = useRef(requestClose)
  useEffect(() => {
    closeRef.current = requestClose
  })

  useEffect(() => {
    selectedRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const save = async (end: ISODate | null) => {
    setSaving(true)
    setError(null)
    try {
      await onSave(end)
      requestClose()
    } catch (err) {
      setError(err instanceof NetworkError ? 'ต้องต่อเน็ตก่อนจึงจะเปลี่ยนวันตัดรอบได้' : 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง')
      setSaving(false)
    }
  }

  const changed = picked !== cycle.end
  const moved = cycle.end !== normal
  const monthOf = (d: ISODate) => parts(d).month

  // วางที่ body: หน้าที่มีแอนิเมชันเลื่อน (transform) จะทำให้ fixed ติดอยู่ในหน้าและอยู่ใต้เมนูล่าง
  return createPortal(
    <div className="fixed inset-0 z-30 flex items-end justify-center pad:items-center">
      <div
        aria-hidden="true"
        onClick={requestClose}
        className={`absolute inset-0 bg-black/40 ${closing ? 'animate-fade-out' : 'animate-fade-in'}`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cutoff-title"
        className={`${closing ? 'animate-sheet-down' : 'animate-sheet-up'} relative flex max-h-dvh w-full max-w-md flex-col gap-4 overflow-y-auto overscroll-contain rounded-t-[24px] pad:rounded-b-[24px] bg-card px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]`}
      >
        <div>
          <h2 id="cutoff-title" className="text-lg font-bold">
            รอบ{formatMonthYear(cycle.year, cycle.month)} ตัดวันที่
          </h2>
          <p className="text-[13px] text-ink-muted">
            เลื่อนเฉพาะรอบนี้ · วันตัดปกติคือ {formatDayMonth(normal)}
          </p>
        </div>

        <div role="radiogroup" aria-label="วันตัดรอบ" className="grid grid-cols-5 gap-2">
          {choices.map((d, i) => {
            const selected = d === picked
            const showMonth = i === 0 || monthOf(d) !== monthOf(choices[i - 1])
            return (
              <button
                key={d}
                ref={selected ? selectedRef : undefined}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${formatDayMonth(d)}${d === normal ? ' (วันตัดปกติ)' : ''}`}
                onClick={() => setPicked(d)}
                className={`flex h-13 flex-col items-center justify-center rounded-xl leading-tight ${
                  selected
                    ? 'animate-pop bg-brand-600 font-bold text-white'
                    : d === normal
                      ? 'border-[1.5px] border-dashed border-brand-600 bg-card'
                      : 'border-[1.5px] border-icon bg-card'
                }`}
              >
                <span className="text-[17px]">{parts(d).day}</span>
                {showMonth && <span className="text-[11px] opacity-85">{formatDayMonth(d).split(' ')[1]}</span>}
              </button>
            )
          })}
        </div>

        <p role="status" className="rounded-xl bg-brand-25 px-3 py-2 text-sm text-ink-2">
          ตัดวันที่ {formatDayMonth(picked)} → รอบนี้ {formatDayMonth(cycle.start)} – {formatDayMonth(picked)} · รอบหน้าเริ่ม{' '}
          {formatDayMonth(addDays(picked, 1))}
        </p>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <PrimaryButton onClick={() => save(picked)} disabled={saving || !changed} aria-busy={saving}>
            {saving ? 'กำลังบันทึก…' : 'บันทึก'}
          </PrimaryButton>
          {moved && (
            <button
              type="button"
              onClick={() => save(null)}
              disabled={saving}
              className="btn-tap flex h-12 items-center justify-center rounded-2xl"
            >
              ใช้วันตัดปกติ ({formatDayMonth(normal)})
            </button>
          )}
          <button type="button" onClick={requestClose} className="btn-option flex h-12 items-center justify-center rounded-2xl font-semibold">
            ยกเลิก
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
