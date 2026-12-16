import { useMemo } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import LoadError from '../components/LoadError'
import PageHead from '../components/PageHead'
import { PageSkeleton } from '../components/Skeleton'
import { useDataActions, useEntriesQuery, useIncomeItemsQuery, useProfileQuery } from '../data/queries'
import { formatDayMonth, todayISO } from '../domain/dates'
import { deductionCount, deductionsForCycle, setDeductions } from '../domain/deductions'
import { profileCycleFor, summarizeCycle } from '../domain/pay'
import { hasWage } from '../domain/salary'
import DeductForm from '../features/income/DeductForm'

/** ฉัน › รายการหัก: ประกันสังคม กองทุน และอื่น ๆ ตามสลิป */
export default function DeductPage() {
  const navigate = useNavigate()
  const fromHome = (useLocation().state as { from?: string } | null)?.from === 'home'
  const today = todayISO()
  const { saveProfile } = useDataActions()
  const profile = useProfileQuery().data
  const { data: items, error: itemsError } = useIncomeItemsQuery()
  const cycle = useMemo(() => (profile ? profileCycleFor(profile, today) : null), [profile, today])
  const { data: entries, error: entriesError } = useEntriesQuery(cycle && { start: cycle.start, end: cycle.end })

  if (profile && !hasWage(profile)) return <Navigate to="/settings/income" replace state={{ from: 'deductions' }} />

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-[18px] pt-[18px] pad:max-w-xl pad:pt-10">
      <PageHead
        to={fromHome ? '/home' : '/settings'}
        back={fromHome ? 'กลับไปหน้าหลัก' : 'กลับไปหน้าฉัน'}
        title="รายการหัก"
        hint={`ดูตัวเลขได้จากสลิป${cycle ? ` เริ่มหักตั้งแต่รอบนี้ (${formatDayMonth(cycle.start)}) รอบก่อน ๆ ไม่เปลี่ยน` : ''}`}
      />
      {itemsError || entriesError ? (
        <LoadError />
      ) : profile && cycle && items && entries ? (
        <DeductForm
          initial={deductionsForCycle(profile, cycle)}
          summary={summarizeCycle(profile, items, entries, cycle, today)}
          year={cycle.year}
          onSave={async (d) => {
            await saveProfile(setDeductions(profile, d, cycle.start))
            navigate('/home', { replace: true, state: { toast: deductionCount(d) > 0 ? 'บันทึกรายการหักแล้ว' : 'บันทึกแล้ว ไม่มีรายการหัก' } })
          }}
        />
      ) : (
        <PageSkeleton cards={[140, 140, 160]} />
      )}
    </main>
  )
}
