import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { IconChevronLeft } from '../components/icons'
import { todayISO } from '../domain/dates'
import { useProfile } from '../data/useProfile'
import { useDataActions } from '../data/queries'
import IncomeForm, { type IncomeFormValue } from '../features/income/IncomeForm'
import PersonForm, { type PersonValue } from '../features/profile/PersonForm'
import StepBar from '../features/profile/StepBar'

/** ตั้งค่าหลังสมัคร 2 ขั้น: 1) ชื่อ + เพศและวันเกิด (ไม่บังคับ) 2) รายได้และรอบงาน · บันทึกครั้งเดียวตอนจบ */
export default function SetupPage() {
  const navigate = useNavigate()
  const { saveIncome } = useDataActions()
  const state = useProfile()
  const [person, setPerson] = useState<PersonValue | null>(null)
  const [step, setStep] = useState<1 | 2>(1)

  if (state.status === 'loading') return null
  if (state.status === 'ready' && state.profile) return <Navigate to="/home" replace />

  const handleIncome = async ({ profile, items }: IncomeFormValue) => {
    await saveIncome({ ...profile, ...person, startedOn: todayISO() }, items)
    navigate('/home', { replace: true })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-[18px] pt-6 pad:max-w-xl pad:pt-10">
      <div className="flex min-h-[46px] items-center gap-3">
        {step === 2 && (
          <button type="button" aria-label="ย้อนกลับ" onClick={() => setStep(1)} className="btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-full">
            <IconChevronLeft />
          </button>
        )}
        <StepBar step={step} total={2} />
      </div>

      {step === 1 ? (
        <div key="step1" className="animate-rise-in flex flex-1 flex-col gap-5">
          <Title title="ให้เรียกคุณว่าอะไร" hint="ใช้ชื่อเล่นได้ เปลี่ยนทีหลังได้" />
          <PersonForm
            initial={person ?? undefined}
            submitLabel="ถัดไป"
            onSubmit={(v) => {
              setPerson(v)
              setStep(2)
              window.scrollTo(0, 0)
            }}
          />
        </div>
      ) : (
        <div key="step2" className="animate-rise-in flex flex-1 flex-col gap-5">
          <Title title="ได้เงินแบบไหน" hint="เลือกแบบที่ได้จริง เพื่อให้เรท OT ตรง" />
          <IncomeForm submitLabel="เริ่มใช้งาน" onSubmit={handleIncome} />
        </div>
      )}
    </main>
  )
}

function Title({ title, hint }: { title: string; hint: string }) {
  return (
    <header>
      <h1 className="text-[28px] leading-snug font-bold">{title}</h1>
      <p className="text-ink-muted">{hint}</p>
    </header>
  )
}
