import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { NetworkError } from '../../data/errors'
import { useDataActions, useIncomeItemsQuery, useProfileQuery } from '../../data/queries'
import type { ISODate } from '../../domain/dates'
import { todayISO } from '../../domain/dates'
import { dayText, dayTotal, emptyDraft, entryFrom, type HoursDraft, type RecordKind } from '../../domain/dayRecord'
import { formatAmount, totalHours } from '../../domain/pay'
import { salaryForDate } from '../../domain/salary'
import type { OtEntry, Profile } from '../../domain/types'
import { useHideAmounts } from '../../lib/useHideAmounts'
import Dock, { type Toast } from '../../components/Dock'
import { RecordContext, type RecordActions } from './recordContext'
import RecordSheet from './RecordSheet'

const UNDO = 'ยกเลิก'

/** แผ่นลงบันทึกและข้อความยืนยัน ใช้ได้จากทุกแท็บ */
export default function RecordProvider({ children }: { children: ReactNode }) {
  const { saveEntry, saveMany, updateProfile } = useDataActions()
  const profile = useProfileQuery().data
  const items = useIncomeItemsQuery().data
  const { hidden } = useHideAmounts()
  const arrived = (useLocation().state as { toast?: string } | null)?.toast // ข้อความจากหน้าที่เพิ่งบันทึกแล้วพากลับมา
  const [sheet, setSheet] = useState<{ date: ISODate; step?: 'ot' | 'holiday'; many?: { dates: ISODate[]; onSaved: () => void } } | null>(null)
  const [toast, setToast] = useState<Toast | null>(() => (arrived ? { text: arrived } : null))
  const [calendarDay, setCalendarDay] = useState<ISODate | null>(null)

  useEffect(() => {
    if (arrived) window.history.replaceState({ ...window.history.state, usr: null }, '') // รีโหลดแล้วไม่ขึ้นซ้ำ
  }, [arrived])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), toast.action?.label === UNDO ? 12000 : 6000) // กดพลาดได้ จึงมีปุ่มค้างไว้ครู่หนึ่ง
    return () => clearTimeout(t)
  }, [toast])

  const actions = useMemo<RecordActions & { save: (e: OtEntry) => Promise<void>; saveAll: (dates: ISODate[], kind: RecordKind, draft: HoursDraft) => Promise<void> }>(() => {
    const open = (date: ISODate, step?: 'ot' | 'holiday') => {
      setToast(null)
      setSheet({ date, step })
    }
    const save = async (e: OtEntry) => {
      await saveEntry(e)
      const payType = profile?.payType ?? 'monthly'
      const total = profile ? dayTotal(e, { payType, wage: salaryForDate(profile, e.workDate) }, items ?? []) : 0
      const ahead = e.workDate > todayISO()
      const day = e.workDate === todayISO() ? 'วันนี้' : 'วันนั้น'
      const money =
        hidden || ahead || total === 0 ? '' : total < 0 ? ` หัก ${formatAmount(-total)} บาท` : payType === 'daily' ? ` ${day}ได้ ${formatAmount(total)} บาท` : ` ได้เพิ่ม ${formatAmount(total)} บาท`
      setToast({ text: `${ahead ? 'ลงล่วงหน้าแล้ว' : 'ลงแล้ว'} ${dayText(e, payType)}${money}`, action: { label: 'แก้ไข', run: () => open(e.workDate) } })
    }
    const saveAll = async (dates: ISODate[], kind: RecordKind, draft: HoursDraft) => {
      const undo = await saveMany(dates, (d, note) => entryFrom(d, kind, draft, note))
      const sample = entryFrom(dates[0], kind, draft)
      const n = `${dates.length} วัน`
      const undoAll = async () => {
        setToast({ text: 'กำลังยกเลิก…' })
        try {
          await undo()
          setToast({ text: `ยกเลิกแล้ว ${n}กลับเป็นเหมือนเดิม` })
        } catch {
          setToast({ text: 'ยกเลิกไม่สำเร็จ', action: { label: 'ลองใหม่', run: undoAll } })
        }
      }
      setToast({
        text: `${dates.every((d) => d > todayISO()) ? 'ลงล่วงหน้าแล้ว' : 'ลงแล้ว'} ${n} ${totalHours(sample) > 0 ? 'วันละ ' : ''}${dayText(sample, profile?.payType)}`,
        action: { label: UNDO, run: undoAll },
      })
    }
    const changeProfile = async (change: (p: Profile) => Profile, undo: (p: Profile) => Profile, text: string, undoneText: string) => {
      const fail = (e: unknown) => setToast({ text: e instanceof NetworkError ? 'ต้องต่อเน็ตก่อนจึงจะเปลี่ยนได้' : 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง' })
      const back = () => updateProfile(undo).then(() => setToast({ text: undoneText }), fail)
      await updateProfile(change).then(() => setToast({ text, action: { label: UNDO, run: back } }), fail)
    }
    return {
      open,
      changeProfile,
      openMany: (dates: ISODate[], onSaved: () => void) => {
        setToast(null)
        setSheet({ date: [...dates].sort()[0], many: { dates, onSaved } })
      },
      save,
      saveAll,
      saveKind: (date: ISODate, kind: RecordKind) => save(entryFrom(date, kind, emptyDraft('ot'))),
      calendarDay,
      setCalendarDay,
    }
  }, [saveEntry, saveMany, updateProfile, profile, items, hidden, calendarDay])

  return (
    <RecordContext value={actions}>
      {children}
      <Dock toast={toast} onNotice={(text) => setToast({ text })} />
      {sheet && (
        <RecordSheet
          key={sheet.date}
          date={sheet.date}
          step={sheet.step}
          onSave={actions.save}
          many={
            sheet.many && {
              dates: sheet.many.dates,
              save: async (kind, draft) => {
                await actions.saveAll(sheet.many!.dates, kind, draft)
                sheet.many!.onSaved()
              },
            }
          }
          onNotice={(text) => setToast({ text })}
          onClose={() => setSheet(null)}
        />
      )}
    </RecordContext>
  )
}
