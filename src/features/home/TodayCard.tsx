import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { useDataActions, useEntryQuery } from '../../data/queries'
import type { ISODate } from '../../domain/dates'
import { defaultStatusFor } from '../../domain/pay'
import type { Profile } from '../../domain/types'
import { useFirstUse } from '../guide/useFirstUse'

/** สิ่งที่ต้องทำวันนี้: ลงโอที หรือแตะครั้งเดียวว่าไม่มี · ลงแล้วการ์ดหายไป (แก้ได้ที่แท็บบันทึก) */
export default function TodayCard({ profile, today }: { profile: Profile; today: ISODate }) {
  const { saveEntry } = useDataActions()
  const entry = useEntryQuery(today).data
  const { firstUse } = useFirstUse(today)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  // กดพลาดได้ เพราะแตะครั้งเดียวจบ จึงมีปุ่มแก้ไขค้างไว้ครู่หนึ่ง
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 6000)
    return () => clearTimeout(t)
  }, [notice])

  if (entry === undefined) return null
  if (entry) return notice && <SavedNotice text={notice} />

  const workday = defaultStatusFor(today, profile.workWeek) === 'work'
  const saveNoOt = async () => {
    setSaving(true)
    setFailed(false)
    try {
      await saveEntry({ workDate: today, status: workday ? 'work' : 'off', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '' })
      setNotice(workday ? 'ลงแล้ว ไปทำงาน ไม่มีโอที' : 'ลงแล้ว วันหยุด')
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-label="วันนี้" className="flex flex-col gap-3 rounded-[20px] border-[1.5px] border-sage-600 bg-sage-25 px-[18px] py-4">
      <div>
        <h2 className="text-[19px] leading-snug font-bold">
          {firstUse ? 'เริ่มลงวันแรกกัน' : workday ? 'วันนี้ทำโอทีไหม' : 'วันนี้ไปทำงานไหม'}
        </h2>
        <p className="mt-0.5 text-[15px] text-ink-2">{firstUse ? 'กดปุ่มซ้าย มีไกด์บอกทีละขั้น' : 'ยังไม่ได้ลงของวันนี้'}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Link to="/record" className="flex h-13 items-center justify-center rounded-[14px] bg-sage-600 text-[17px] font-semibold text-white">
          {workday ? 'ลงโอที' : 'ไปทำงาน'}
        </Link>
        <button type="button" onClick={saveNoOt} disabled={saving} className="btn-tap h-13 rounded-[14px] text-[17px]">
          {saving ? 'กำลังบันทึก…' : workday ? 'ไม่มีโอที' : 'หยุด'}
        </button>
      </div>
      {failed && (
        <p role="alert" className="text-[15px] text-danger">
          บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง
        </p>
      )}
    </section>
  )
}

/** วางที่ body: หน้าที่มีแอนิเมชันเลื่อนจะทำให้ fixed ติดอยู่ในหน้า */
function SavedNotice({ text }: { text: string }) {
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-4 wide:bottom-6">
      <div role="status" className="animate-rise-in pointer-events-auto flex items-center gap-3 rounded-2xl bg-ink py-2 pr-2 pl-4 text-[15px] text-on-ink shadow-lg">
        {text}
        <Link to="/record" className="flex h-11 items-center rounded-xl border border-on-ink-muted px-4 font-semibold">
          แก้ไข
        </Link>
      </div>
    </div>,
    document.body,
  )
}
