import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useDataActions, useIncomeItemsQuery, useProfileQuery } from '../../data/queries'
import type { ISODate } from '../../domain/dates'
import { todayISO } from '../../domain/dates'
import { dayText, dayTotal, emptyDraft, entryFrom, type RecordKind } from '../../domain/dayRecord'
import { formatAmount } from '../../domain/pay'
import { salaryForDate } from '../../domain/salary'
import type { OtEntry } from '../../domain/types'
import { useHideAmounts } from '../../lib/useHideAmounts'
import Dock, { type Toast } from '../../components/Dock'
import { RecordContext, type RecordActions } from './recordContext'
import RecordSheet from './RecordSheet'

/** แผ่นลงบันทึกและข้อความยืนยัน ใช้ได้จากทุกแท็บ */
export default function RecordProvider({ children }: { children: ReactNode }) {
  const { saveEntry } = useDataActions()
  const profile = useProfileQuery().data
  const items = useIncomeItemsQuery().data
  const { hidden } = useHideAmounts()
  const arrived = (useLocation().state as { toast?: string } | null)?.toast // ข้อความจากหน้าที่เพิ่งบันทึกแล้วพากลับมา
  const [sheet, setSheet] = useState<{ date: ISODate; step?: 'ot' | 'holiday' } | null>(null)
  const [toast, setToast] = useState<Toast | null>(() => (arrived ? { text: arrived } : null))
  const [calendarDay, setCalendarDay] = useState<ISODate | null>(null)

  useEffect(() => {
    if (arrived) window.history.replaceState({ ...window.history.state, usr: null }, '') // รีโหลดแล้วไม่ขึ้นซ้ำ
  }, [arrived])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 6000) // กดพลาดได้ จึงมีปุ่มแก้ไขค้างไว้ครู่หนึ่ง
    return () => clearTimeout(t)
  }, [toast])

  const actions = useMemo<RecordActions & { save: (e: OtEntry) => Promise<void> }>(() => {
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
      setToast({ text: `${ahead ? 'ลงล่วงหน้าแล้ว' : 'ลงแล้ว'} ${dayText(e, payType)}${money}`, edit: () => open(e.workDate) })
    }
    return {
      open,
      save,
      saveKind: (date: ISODate, kind: RecordKind) => save(entryFrom(date, kind, emptyDraft('ot'))),
      calendarDay,
      setCalendarDay,
    }
  }, [saveEntry, profile, items, hidden, calendarDay])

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
          onNotice={(text) => setToast({ text })}
          onClose={() => setSheet(null)}
        />
      )}
    </RecordContext>
  )
}
