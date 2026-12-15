import { useState } from 'react'
import { Link } from 'react-router'
import { useDataActions, useEntryQuery } from '../../data/queries'
import type { ISODate } from '../../domain/dates'
import { daySummary } from '../../domain/home'
import { defaultStatusFor, formatBaht } from '../../domain/pay'
import type { Profile } from '../../domain/types'
import { useFirstUse } from '../guide/useFirstUse'

/** สิ่งที่ต้องทำวันนี้: ลงโอที หรือแตะครั้งเดียวว่าไม่มี · ลงแล้วเปลี่ยนเป็นสรุปของวัน */
export default function TodayCard({ profile, today, hidden }: { profile: Profile; today: ISODate; hidden: boolean }) {
  const { saveEntry } = useDataActions()
  const entry = useEntryQuery(today).data
  const { firstUse } = useFirstUse(today)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  if (entry === undefined) return <span aria-hidden="true" className="block h-[150px] animate-pulse rounded-[20px] border border-line bg-card" />

  if (entry) {
    const s = daySummary(profile, entry)
    return (
      <section aria-label="วันนี้" className="animate-rise-in flex items-center gap-3 rounded-[20px] border border-line bg-card px-[18px] py-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sage-600 text-white">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <div className="min-w-0 flex-1" role="status">
          <h2 className="text-lg leading-snug font-bold">วันนี้ลงแล้ว</h2>
          <p className="text-[15px] text-ink-2">
            {s.text}
            {s.amount > 0 && !hidden && ` · ได้ ${formatBaht(s.amount)} บาท`}
          </p>
        </div>
        <Link to="/record" className="btn-tap flex h-11 shrink-0 items-center rounded-xl px-4">
          แก้ไข
        </Link>
      </section>
    )
  }

  const workday = defaultStatusFor(today, profile.workWeek) === 'work'
  const saveNoOt = async () => {
    setSaving(true)
    setFailed(false)
    try {
      await saveEntry({ workDate: today, status: workday ? 'work' : 'off', hours1: 0, hours15: 0, hours2: 0, hours3: 0, note: '' })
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
