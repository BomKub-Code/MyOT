import { useState } from 'react'
import { useEntryQuery } from '../../data/queries'
import { formatThaiDate, type ISODate } from '../../domain/dates'
import { defaultStatusFor } from '../../domain/pay'
import type { Profile } from '../../domain/types'
import { useRecord } from '../record/recordContext'

/** คำถามเดียวของวัน: ลง OT หรือแตะครั้งเดียวว่าไม่มี · ลงแล้วการ์ดหายไป */
export default function TodayCard({ profile, today, isNew }: { profile: Profile; today: ISODate; isNew: boolean }) {
  const { open, saveKind } = useRecord()
  const entry = useEntryQuery(today).data
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle')
  if (entry !== null) return null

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
        <p className="text-[15px]">
          {isNew && 'ลงวันแรกกันเลย · '}
          {formatThaiDate(today)}
        </p>
        <h2 className="mt-0.5 text-[26px] leading-snug font-bold">{workday ? 'วันนี้ทำ OT ไหม' : 'วันนี้ไปทำงานไหม'}</h2>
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
