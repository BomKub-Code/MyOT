import { Navigate, useNavigate } from 'react-router'
import { useProfile } from '../data/useProfile'
import { useRepo } from '../data/useRepo'
import IncomeForm, { type IncomeFormValue } from '../features/income/IncomeForm'

/** ฟีเจอร์ 2: ตั้งค่ารายได้หลังสมัคร (ทำครั้งเดียวก่อนเริ่มใช้งาน) */
export default function SetupPage() {
  const repo = useRepo()
  const navigate = useNavigate()
  const state = useProfile()

  if (state.status === 'loading') return null
  if (state.status === 'ready' && state.profile) return <Navigate to="/record" replace />

  const handleSubmit = async ({ profile, items }: IncomeFormValue) => {
    await repo.saveProfile(profile)
    await repo.replaceIncomeItems(items)
    navigate('/record', { replace: true })
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-4 pt-7">
      <header className="flex flex-col gap-1.5 px-1">
        <h1 className="text-[26px] leading-snug font-bold">ตั้งค่ารายได้ของคุณ</h1>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          ใช้คำนวณเงินโอทีและสรุปรายรอบ แก้ไขทีหลังได้ในหน้าตั้งค่า
        </p>
      </header>
      <IncomeForm submitLabel="เริ่มใช้งาน" onSubmit={handleSubmit} />
    </main>
  )
}
