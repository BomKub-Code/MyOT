import { useState } from 'react'
import { IconCheck } from '../../components/icons'
import { useCheckinsQuery, useEntryQuery } from '../../data/queries'
import { formatThaiDate, type ISODate } from '../../domain/dates'
import { dayText } from '../../domain/dayRecord'
import { CHECKIN_POINTS } from '../../domain/level'
import { defaultStatusFor, formatDuration, totalHours } from '../../domain/pay'
import type { OtEntry, Profile } from '../../domain/types'
import { useRecord } from '../record/recordContext'

/** คำถามเดียวของวัน: ลง OT หรือแตะครั้งเดียวว่าไม่มี · ตอบแล้วเหลือแถวบอกว่าเช็กอินแล้ว */
export default function TodayCard({ profile, today, isNew }: { profile: Profile; today: ISODate; isNew: boolean }) {
  const { open, saveKind } = useRecord()
  const entry = useEntryQuery(today).data
  const checkins = useCheckinsQuery().data
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle')
  const checked = checkins?.includes(today)
  if (entry === undefined) return null
  // ลงล่วงหน้าไว้ = ยังไม่ได้เช็กอิน และไม่มีคำถามเหลือให้ตอบ
  if (entry !== null) return checked ? <CheckedIn entry={entry} profile={profile} /> : null

  const workday = defaultStatusFor(today, profile.workWeek) === 'work'
  const quick = async () => {
    setState('saving')
    try {
      await saveKind(today, workday ? 'work' : 'off')
      setState('idle')
    } catch {
      setState('failed')
    }
  }
  return (
    <section aria-label="วันนี้" className="flex flex-col gap-4 rounded-[24px] bg-brand-600 p-5 text-white">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1">
          <p className="text-[15px]">
            {isNew && 'ลงวันแรกกันเลย · '}
            {formatThaiDate(today)}
          </p>
          {checked === false && <span className="shrink-0 rounded-full bg-white px-3 py-0.5 text-sm font-bold text-on-act">เช็กอิน +{CHECKIN_POINTS} แต้ม</span>}
        </div>
        <h2 className="mt-1 text-[26px] leading-snug font-bold">{workday ? 'วันนี้ทำ OT ไหม' : 'วันนี้ไปทำงานไหม'}</h2>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => open(today, workday ? 'ot' : 'holiday')} className="h-14 rounded-2xl bg-act text-lg font-bold text-on-act">
          {workday ? 'ลง OT' : 'ไปทำงาน'}
        </button>
        <button type="button" onClick={quick} disabled={state === 'saving'} className="h-14 rounded-2xl border-[1.5px] border-current text-lg font-semibold disabled:opacity-70">
          {state === 'saving' ? 'กำลังบันทึก…' : workday ? 'ไม่มี OT' : 'หยุด'}
        </button>
      </div>
      {state === 'failed' && <p role="alert">บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง</p>}
    </section>
  )
}

function answerText(e: OtEntry, profile: Profile): string {
  if (e.status === 'work') {
    const hours = totalHours(e)
    return hours > 0 ? `มี OT ${formatDuration(hours)}` : 'ไม่มี OT'
  }
  return dayText(e, profile.payType)
}

function CheckedIn({ entry, profile }: { entry: OtEntry; profile: Profile }) {
  return (
    <section aria-label="เช็กอินวันนี้" className="flex items-center gap-3 rounded-[20px] border border-line bg-card p-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
        <IconCheck />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-bold">เช็กอินวันนี้แล้ว</h2>
        <p className="text-sm text-ink-muted">{answerText(entry, profile)} · พรุ่งนี้กลับมาเช็กอินได้อีก</p>
      </div>
      <span className="shrink-0 rounded-full bg-act/25 px-3 py-1 font-bold">+{CHECKIN_POINTS} แต้ม</span>
    </section>
  )
}
