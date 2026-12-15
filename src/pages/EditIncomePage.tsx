import { useNavigate } from 'react-router'
import PageHead from '../components/PageHead'
import { PageSkeleton } from '../components/Skeleton'
import { useDataActions, useIncomeItemsQuery, useProfileQuery } from '../data/queries'
import IncomeForm, { type IncomeFormValue } from '../features/income/IncomeForm'

/** ฟีเจอร์ 6: แก้ไขรายได้ ใช้ฟอร์มเดียวกับหน้าตั้งค่าครั้งแรก */
export default function EditIncomePage() {
  const navigate = useNavigate()
  const { saveIncome } = useDataActions()
  const profile = useProfileQuery().data
  const items = useIncomeItemsQuery().data
  const data = profile && items ? { profile, items } : null

  const handleSubmit = async ({ profile, items }: IncomeFormValue) => {
    await saveIncome(profile, items)
    navigate('/settings', { replace: true })
  }

  return (
    <main className="mx-auto flex max-w-md pad:max-w-xl pad:pt-10 flex-col gap-4 px-[18px] pt-[18px]">
      <PageHead to="/settings" back="กลับไปหน้าฉัน" title="แก้ไขรายได้" hint="เงินเดือนเลือกได้ว่าเริ่มใช้รอบไหน ส่วนรายได้อื่นและรอบเงินเดือนใช้กับทุกรอบ" />
      {data ? (
        <IncomeForm
          initialProfile={data.profile}
          initialItems={data.items}
          submitLabel="บันทึกการแก้ไข"
          onSubmit={handleSubmit}
        />
      ) : (
        <PageSkeleton cards={[142, 127, 127, 230]} />
      )}
    </main>
  )
}
