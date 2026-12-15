import { useEffect, useRef, useState } from 'react'
import PageHead from '../components/PageHead'
import { PrimaryButton } from '../components/ui'
import { useEntriesQuery, useProfileQuery } from '../data/queries'
import { lastDayOfMonth, makeISO, parts, todayISO } from '../domain/dates'
import { titleFor } from '../domain/level'
import { formatDuration, fromMinutes, toMinutes, totalHours } from '../domain/pay'
import { useLevel } from '../features/level/useLevel'
import { drawShareCard, toPngFile } from '../lib/shareCard'
import { usePlace } from '../lib/usePlace'

/** แชร์ฉายาเป็นรูป: เลือกได้ว่าจะใส่ชื่อและชั่วโมง OT ไหม */
export default function SharePage() {
  const t = parts(todayISO())
  const level = useLevel()
  const name = useProfileQuery().data?.displayName
  const entries = useEntriesQuery({ start: makeISO(t.year, t.month, 1), end: makeISO(t.year, t.month, lastDayOfMonth(t.year, t.month)) }).data
  const [place] = usePlace()
  const [showName, setShowName] = useState(true)
  const [showHours, setShowHours] = useState(true)
  const [message, setMessage] = useState<string | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  const hours = entries ? formatDuration(fromMinutes(entries.reduce((m, e) => m + toMinutes(totalHours(e)), 0))) : null
  const who = level ? `${showName && name ? `${name} · ` : ''}Lv.${level.level}` : null
  const title = level && titleFor(level.name, place)
  const caption = level?.caption
  useEffect(() => {
    if (!canvas.current || !who || !title || !caption || hours === null) return
    drawShareCard(canvas.current, { who, title, caption, hours: showHours ? hours : null }).catch(() => setMessage('สร้างรูปไม่สำเร็จ ลองเปิดหน้านี้ใหม่'))
  }, [who, title, caption, hours, showHours])

  const save = (file: File) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
    setMessage('บันทึกรูปแล้ว')
  }
  const run = async (how: 'save' | 'share') => {
    if (!canvas.current) return
    setMessage(null)
    try {
      const file = await toPngFile(canvas.current)
      if (how === 'share' && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] })
      else save(file) // เครื่องที่แชร์รูปไม่ได้ ให้เป็นไฟล์แทน
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMessage('ทำไม่สำเร็จ ลองใหม่อีกครั้ง') // AbortError = ผู้ใช้ปิดหน้าแชร์เอง
    }
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-[18px] pt-[18px] pb-[max(2rem,env(safe-area-inset-bottom))] pad:pt-10">
      <PageHead to="/level" back="กลับไป Level ของฉัน" title="แชร์ฉายา" />
      <canvas
        ref={canvas}
        width={1080}
        height={1350}
        role="img"
        aria-label={`รูปสำหรับแชร์ ${who ?? ''} ${title ?? ''}${showHours && hours ? ` OT เดือนนี้ ${hours}` : ''}`}
        className="mx-auto aspect-[4/5] w-[86%] rounded-[28px] bg-[#1F2A40]"
      />
      <div>
        <Check label="แสดงชั่วโมง OT เดือนนี้" checked={showHours} onChange={setShowHours} />
        <Check label="แสดงชื่อในรูป" checked={showName} onChange={setShowName} />
      </div>
      <p className="text-[15px] text-ink-muted">ในรูปไม่มีเงินเดือนหรือยอดเงิน</p>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => run('save')} className="btn-tap h-14 rounded-[18px]">
          บันทึกรูป
        </button>
        <PrimaryButton onClick={() => run('share')}>แชร์</PrimaryButton>
      </div>
      <p role="status" className="min-h-6 text-center text-[15px] text-ink-muted">
        {message}
      </p>
    </main>
  )
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center justify-between gap-3 border-t border-divider first:border-t-0">
      {label}
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-6 shrink-0 accent-brand-700" />
    </label>
  )
}
