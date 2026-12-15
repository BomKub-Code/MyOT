import { Link, useNavigate } from 'react-router'
import { IconChevronLeft } from '../components/icons'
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
    <main className="mx-auto flex max-w-md pad:max-w-xl pad:pt-10 flex-col gap-4 px-4 pt-4">
      <header className="flex flex-col gap-1 px-1">
        <Link to="/settings" className="btn-tap mb-2 flex min-h-11 items-center gap-1 self-start rounded-full pr-4 pl-2.5">
          <IconChevronLeft />
          ตั้งค่า
        </Link>
        <h1 className="text-[26px] leading-snug font-bold">แก้ไขรายได้</h1>
        <p className="text-sm leading-relaxed text-ink-muted">
          เงินเดือนเลือกได้ว่าเริ่มใช้รอบไหน ส่วนรายได้อื่นและรอบเงินเดือนใช้กับทุกรอบ
        </p>
      </header>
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
