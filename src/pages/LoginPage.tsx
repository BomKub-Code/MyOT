import { useState } from 'react'
import { DELETED_KEY, useAuth } from '../auth/useAuth'
import { Spinner } from '../components/ui'

export default function LoginPage() {
  const { signInWithGoogle, signInAsGuest } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // เพิ่งลบบัญชี → ขึ้นข้อความยืนยันครั้งเดียว
  const [justDeleted] = useState(() => {
    const v = sessionStorage.getItem(DELETED_KEY) !== null
    sessionStorage.removeItem(DELETED_KEY)
    return v
  })

  const handleLogin = async () => {
    setBusy(true)
    setError(null)
    try {
      await signInWithGoogle() // ระบบจะพาไปหน้า Google แล้วกลับมาที่แอป
    } catch {
      setError('เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง')
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] duo:grid duo:max-w-4xl duo:grid-cols-2 duo:content-center duo:items-center duo:gap-x-12 duo:py-6">
      {justDeleted && (
        <p role="status" className="animate-drop-in duo:col-span-2 duo:mb-6 rounded-2xl bg-sage-25 px-4 py-3 text-center text-[15px] text-sage-700">
          ลบบัญชีและข้อมูลทั้งหมดแล้ว ขอบคุณที่ใช้ MyOT
        </p>
      )}
      <div className="flex flex-1 flex-col justify-center gap-5">
        <div className="animate-rise-far flex size-16 items-center justify-center rounded-[20px] bg-sage-50">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-sage-600" aria-hidden="true">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2" />
            <path d="M9 2h6" />
          </svg>
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="animate-rise-far delay-1 text-[34px] leading-tight font-bold">MyOT</h1>
          <p className="animate-rise-far delay-2 text-[17px] leading-relaxed text-ink-soft">
            จดชั่วโมงโอทีได้ในไม่กี่วินาที
            <br />
            แล้วดูว่าเดือนนี้ได้เงินเท่าไหร่ ไม่ต้องคิดเลขเอง
          </p>
        </div>
      </div>

      <div className="animate-rise-far delay-3 flex flex-col gap-5 rounded-[20px] border border-line bg-card px-5 py-6">
        <button
          type="button"
          onClick={handleLogin}
          disabled={busy}
          className="flex h-14 items-center justify-center gap-2.5 rounded-[14px] bg-sage-600 text-lg font-semibold text-white transition active:scale-[0.98] disabled:opacity-60"
        >
          {busy && <Spinner />}
          {busy ? 'กำลังไปที่ Google…' : 'เข้าสู่ระบบด้วย Google'}
        </button>
        {error && (
          <p role="alert" className="text-center text-sm text-danger">
            {error}
          </p>
        )}
        <p className="text-center text-sm leading-relaxed text-ink-muted">
          ใช้บัญชี Google ที่มีอยู่แล้ว ไม่ต้องตั้งรหัสผ่าน
        </p>
        {signInAsGuest && (
          <button
            type="button"
            onClick={signInAsGuest}
            className="h-12 rounded-[14px] border border-dashed border-line-dash text-[15px] text-ink-soft"
          >
            เข้าโหมดทดลอง (ยังไม่ได้ตั้งค่า Supabase)
          </button>
        )}
      </div>
    </main>
  )
}
