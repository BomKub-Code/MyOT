import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { IconChevronLeft } from '../components/icons'
import { todayISO } from '../domain/dates'
import { useProfile } from '../data/useProfile'
import { useDataActions } from '../data/queries'
import IncomeForm, { type IncomeFormValue } from '../features/income/IncomeForm'
import NameAgeForm, { type NameAgeValue } from '../features/profile/NameAgeForm'
import StepBar from '../features/profile/StepBar'

/** ตั้งค่าหลังสมัคร 2 ขั้น: 1) ชื่อ + อายุ (ไม่บังคับ) 2) รายได้ · บันทึกครั้งเดียวตอนจบ */
export default function SetupPage() {
  const navigate = useNavigate()
  const { saveIncome } = useDataActions()
  const state = useProfile()
  const [person, setPerson] = useState<NameAgeValue | null>(null)
  const [step, setStep] = useState<1 | 2>(1)

  if (state.status === 'loading') return null
  if (state.status === 'ready' && state.profile) return <Navigate to="/record" replace />

  const handleIncome = async ({ profile, items }: IncomeFormValue) => {
    await saveIncome({ ...profile, ...person, startedOn: todayISO() }, items)
    navigate('/record', { replace: true })
  }

  return (
    <main className="mx-auto flex max-w-md pad:max-w-xl pad:pt-10 flex-col gap-5 px-4 pt-5">
      <div className="flex flex-col gap-2 px-1">
        <StepBar step={step} total={2} />
        {step === 2 && (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="btn-tap mb-2 flex min-h-11 items-center gap-1 self-start rounded-full pr-4 pl-2.5"
          >
            <IconChevronLeft />
            ย้อนกลับ
          </button>
        )}
      </div>

      {step === 1 ? (
        <div key="step1" className="animate-rise-in flex flex-col gap-5">
          <header className="flex flex-col gap-1.5 px-1">
            <h1 className="text-[26px] leading-snug font-bold">ยินดีต้อนรับสู่ MyOT</h1>
            <p className="text-[15px] leading-relaxed text-ink-soft">บอกชื่อก่อน แล้วค่อยใส่รายได้ในขั้นถัดไป</p>
          </header>
          <NameAgeForm
            initial={person ?? undefined}
            submitLabel="ถัดไป · ใส่รายได้"
            onSubmit={(v) => {
              setPerson(v)
              setStep(2)
              window.scrollTo(0, 0)
            }}
          />
        </div>
      ) : (
        <div key="step2" className="animate-rise-in flex flex-col gap-5">
          <header className="flex flex-col gap-1.5 px-1">
            <h1 className="text-[26px] leading-snug font-bold">สวัสดี คุณ{person?.displayName}</h1>
            <p className="text-[15px] leading-relaxed text-ink-soft">
              ใส่รายได้ แอปจะคิดค่าโอทีให้เอง แก้ไขทีหลังได้ในหน้าตั้งค่า
            </p>
          </header>
          <IncomeForm submitLabel="เริ่มใช้งาน" onSubmit={handleIncome} />
        </div>
      )}
    </main>
  )
}
