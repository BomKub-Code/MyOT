import { useAuth } from '../auth/useAuth'
import PlaceholderPage from './PlaceholderPage'

export default function SettingsPage() {
  const { user, signOut } = useAuth()
  return (
    <div className="flex flex-col gap-4">
      <PlaceholderPage title="ตั้งค่า" feature="ฟีเจอร์ 6" />
      <p className="px-1 text-sm text-ink-muted">
        {user?.isGuest ? 'โหมดทดลอง (ข้อมูลเก็บในเครื่องนี้)' : user?.email}
      </p>
      <button
        type="button"
        onClick={() => signOut()}
        className="h-13 rounded-2xl border border-[#E2CFC4] bg-card font-semibold text-danger"
      >
        ออกจากระบบ
      </button>
    </div>
  )
}
