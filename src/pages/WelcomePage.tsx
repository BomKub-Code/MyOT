import { Navigate, useNavigate } from 'react-router'
import { useDataActions, useProfileQuery } from '../data/queries'
import NameAgeForm from '../features/profile/NameAgeForm'

/** ผู้ใช้ที่สมัครก่อนมีหน้านี้: ถามชื่อ (และอายุ ถ้าอยากใส่) ครั้งเดียว แล้วกลับไปใช้งานต่อ */
export default function WelcomePage() {
  const navigate = useNavigate()
  const { saveProfile } = useDataActions()
  const profile = useProfileQuery().data

  if (profile === undefined) return null
  if (profile === null) return <Navigate to="/setup" replace />
  if (profile.displayName) return <Navigate to="/record" replace />

  return (
    <main className="animate-rise-in mx-auto flex max-w-md pad:max-w-xl pad:pt-10 flex-col gap-5 px-4 pt-7">
      <header className="flex flex-col gap-1.5 px-1">
        <h1 className="text-[26px] leading-snug font-bold">อยากให้เราเรียกคุณว่าอะไร</h1>
        <p className="text-[15px] leading-relaxed text-ink-soft">ถามครั้งเดียว ข้อมูลรายได้และบันทึกเดิมของคุณยังอยู่ครบ</p>
      </header>
      <NameAgeForm
        submitLabel="บันทึก"
        onSubmit={async (v) => {
          await saveProfile({ ...profile, ...v })
          navigate('/record', { replace: true })
        }}
      />
    </main>
  )
}
