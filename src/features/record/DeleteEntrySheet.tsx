import ConfirmSheet from '../../components/ConfirmSheet'
import { IconTrash } from '../../components/icons'
import { dailyModeOf, DAILY_MODE_OPTIONS } from '../../domain/dailyDay'
import { formatThaiDate } from '../../domain/dates'
import { deleteEffect, type DeleteEffect } from '../../domain/deleteEntry'
import { formatDuration } from '../../domain/pay'
import { RATE_INFO, RATE_KEYS } from '../../domain/rates'
import type { DayStatus, OtEntry, Profile } from '../../domain/types'

const STATUS_LABEL: Record<DayStatus, string> = { work: 'วันทำงาน', off: 'วันหยุด', leave: 'ลา' }

const effectText = (dayWord: string): Record<Exclude<DeleteEffect, null>, string> => ({
  locked: `${dayWord}อยู่ก่อนรอบที่คุณเริ่มใช้แอป ลบแล้วจะลงใหม่ไม่ได้`,
  countsAsWork: `ลบแล้ว แอปจะนับ${dayWord}เป็นวันทำงานที่ได้ค่าแรง ถ้าไม่ได้ไปทำงาน ให้เก็บบันทึกไว้`,
  losesWage: `ลบแล้ว ค่าแรงของ${dayWord}จะไม่ถูกนับในยอดเงิน`,
})

type Props = { entry: OtEntry; profile: Profile; dayWord: string; onDelete: () => Promise<void>; onClose: () => void }

/** ยืนยันก่อนลบบันทึก: ให้เห็นว่ากำลังจะลบอะไร (ข้อมูลที่บันทึกไว้จริง ไม่ใช่ค่าที่กำลังแก้ในฟอร์ม) */
export default function DeleteEntrySheet({ entry, profile, dayWord, onDelete, onClose }: Props) {
  const mode = dailyModeOf(entry, entry.status)
  const day =
    profile.payType === 'daily' ? DAILY_MODE_OPTIONS.find((o) => o.value === mode)?.label : STATUS_LABEL[entry.status]
  const rates = RATE_KEYS.filter((k) => (entry[k] ?? 0) > 0)
  const effect = deleteEffect(profile, entry)

  return (
    <ConfirmSheet
      icon={<IconTrash size={24} />}
      title={`ลบบันทึกของ${dayWord}ไหม`}
      confirmLabel="ลบบันทึก"
      busyLabel="กำลังลบ…"
      cancelLabel="เก็บไว้"
      errorText="ลบไม่สำเร็จ ลองใหม่อีกครั้ง"
      onConfirm={onDelete}
      onClose={onClose}
    >
      <div className="rounded-2xl border border-line bg-field px-4 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">{formatThaiDate(entry.workDate)}</span>
          <span className="shrink-0 text-[15px] text-ink-soft">{day}</span>
        </div>
        {rates.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1 border-t border-divider pt-2">
            {rates.map((k) => (
              <li key={k} className="flex items-center gap-2.5 text-[15px]">
                <span aria-hidden="true" className={`size-2.5 rounded-full ${RATE_INFO[k].dot}`} />
                <span className="flex-1">{RATE_INFO[k].label}</span>
                <span className="font-semibold tabular-nums">{formatDuration(entry[k] ?? 0)}</span>
              </li>
            ))}
          </ul>
        )}
        {entry.note && <p className="mt-2 border-t border-divider pt-2 text-[15px] break-words text-ink-soft">หมายเหตุ: {entry.note}</p>}
      </div>
      {effect && <p className="font-medium text-danger">{effectText(dayWord)[effect]}</p>}
      <p className="text-[15px] text-ink-2">ลบแล้วกู้คืนไม่ได้</p>
    </ConfirmSheet>
  )
}
