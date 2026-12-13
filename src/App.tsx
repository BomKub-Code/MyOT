import { useAuth } from './auth/useAuth'
import LoginPage from './pages/LoginPage'

function App() {
  const { session, loading, signOut } = useAuth()

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-ink-muted">
        กำลังโหลด…
      </main>
    )
  }

  if (!session) return <LoginPage />

  // ชั่วคราว: หน้าหลังเข้าสู่ระบบ (จะแทนที่ด้วยหน้าตั้งค่ารายได้ / หน้าบันทึก)
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <h1 className="text-2xl font-bold">เข้าสู่ระบบแล้ว</h1>
      <p className="text-ink-soft">{session.user.email}</p>
      <button
        type="button"
        onClick={() => signOut()}
        className="h-13 rounded-2xl border border-[#E2CFC4] bg-card font-semibold text-danger"
      >
        ออกจากระบบ
      </button>
    </main>
  )
}

export default App
