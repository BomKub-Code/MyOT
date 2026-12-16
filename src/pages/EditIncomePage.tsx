import { useLocation, useNavigate } from 'react-router'
import PageHead from '../components/PageHead'
import { PageSkeleton } from '../components/Skeleton'
import { useDataActions, useIncomeItemsQuery, useProfileQuery } from '../data/queries'
import { hasWage } from '../domain/salary'
import IncomeForm, { type IncomeFormValue } from '../features/income/IncomeForm'

/** ฟีเจอร์ 6: แก้ไขรายได้ ใช้ฟอร์มเดียวกับหน้าตั้งค่าครั้งแรก · คนที่ยังไม่ใส่เงินเดือนมาใส่ที่นี่ */
export default function EditIncomePage() {
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from // home / deductions = ตั้งใจมาใส่เงินเดือน
  const { saveIncome } = useDataActions()
  const profile = useProfileQuery().data
  const items = useIncomeItemsQuery().data
  const had = profile ? hasWage(profile) : true
  const word = profile?.payType === 'daily' ? 'ค่าแรง' : 'เงินเดือน'
  const home = from === 'home'

  const handleSubmit = async ({ profile, items }: IncomeFormValue) => {
    await saveIncome(profile, items)
    if (!had && hasWage(profile)) navigate('/home', { replace: true, state: { toast: `ใส่${profile.payType === 'daily' ? 'ค่าแรง' : 'เงินเดือน'}แล้ว เห็นยอดเงินได้เลย` } })
    else navigate(home ? '/home' : '/settings', { replace: true })
  }
  const handleRemove = async (v: IncomeFormValue) => {
    await saveIncome(v.profile, v.items)
    navigate('/home', { replace: true, state: { toast: `ลบ${word}แล้ว ชั่วโมงยังอยู่ครบ` } })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md pad:max-w-xl pad:pt-10 flex-col gap-4 px-[18px] pt-[18px]">
      <PageHead
        to={home ? '/home' : '/settings'}
        back={home ? 'กลับไปหน้าหลัก' : 'กลับไปหน้าฉัน'}
        title={had ? 'แก้ไขรายได้' : 'รายได้และรอบงาน'}
        hint={had ? 'เงินเดือนเลือกได้ว่าเริ่มใช้รอบไหน ส่วนรายได้อื่นและรอบเงินเดือนใช้กับทุกรอบ' : `ใส่${word}แล้ว แอปคิดเงินจากชั่วโมงที่ลงไว้แล้วให้ด้วย`}
      />
      {profile && items ? (
        <IncomeForm
          initialProfile={profile}
          initialItems={items}
          submitLabel={had ? 'บันทึกการแก้ไข' : 'บันทึก'}
          startWithHoursOnly={!had && !from}
          onSubmit={handleSubmit}
          onRemoveWage={handleRemove}
        />
      ) : (
        <PageSkeleton cards={[142, 127, 127, 230]} />
      )}
    </main>
  )
}
