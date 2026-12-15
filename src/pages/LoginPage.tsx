import { useState } from 'react'
import { Link } from 'react-router'
import logo from '../assets/logo.webp'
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
        <p role="status" className="animate-drop-in duo:col-span-2 duo:mb-6 rounded-2xl bg-brand-25 px-4 py-3 text-center text-[15px] text-brand-700">
          ลบบัญชีและข้อมูลทั้งหมดแล้ว ขอบคุณที่ใช้ MyOT
        </p>
      )}
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className="animate-rise-far size-[232px] overflow-hidden rounded-full bg-[#C9D1E0]">
          <img src={logo} alt="" width={232} height={232} className="size-full object-contain mix-blend-multiply" />
        </span>
        <h1 className="animate-rise-far delay-1 mt-5 text-[40px] leading-tight font-bold">MyOT</h1>
        <p className="animate-rise-far delay-2 mt-1.5 text-lg leading-relaxed text-ink-muted">
          เหนื่อยแล้วต้องได้เงินครบ
          <br />
          จด OT วันละไม่กี่วินาที
        </p>
      </div>

      <div className="animate-rise-far delay-3 flex flex-col gap-3.5">
        <button
          type="button"
          onClick={handleLogin}
          disabled={busy}
          className="flex h-15 items-center justify-center gap-2.5 rounded-[18px] bg-act text-[19px] font-bold text-on-act transition active:scale-[0.98] disabled:opacity-60"
        >
          {busy && <Spinner />}
          {busy ? 'กำลังไปที่ Google…' : 'เข้าสู่ระบบด้วย Google'}
        </button>
        {error && (
          <p role="alert" className="text-center text-[15px] text-danger">
            {error}
          </p>
        )}
        <p className="text-center text-sm leading-11 text-ink-muted">
          ไม่ต้องตั้งรหัสผ่าน ·{' '}
          <Link to="/privacy" className="inline-block text-ink underline underline-offset-2">
            นโยบายความเป็นส่วนตัว
          </Link>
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
