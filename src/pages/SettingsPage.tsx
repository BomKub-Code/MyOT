import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { IconChevronRight } from '../components/icons'
import { Card, ChoiceButtons } from '../components/ui'
import { useProfileQuery } from '../data/queries'
import { isOfflineRepo, useRepo } from '../data/useRepo'
import { todayISO } from '../domain/dates'
import { deductionCount, deductionsForCycle } from '../domain/deductions'
import { titleFor, type Place } from '../domain/level'
import { formatAmountInput } from '../domain/number'
import { profileCycleFor } from '../domain/pay'
import { hasWage, salaryForDate } from '../domain/salary'
import { MyAvatar } from '../features/avatar/AvatarView'
import LevelRing from '../features/level/LevelRing'
import { useLevel } from '../features/level/useLevel'
import SignOutSheet from '../features/profile/SignOutSheet'
import { useThemePref } from '../lib/theme'
import { useHideAmounts } from '../lib/useHideAmounts'
import { usePlace } from '../lib/usePlace'

const THEME_TEXT = { system: 'ตามเครื่อง', light: 'สว่าง', dark: 'มืด' }

/** ฉัน: Level ข้อมูลส่วนตัว และการตั้งค่า */
export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const profile = useProfileQuery().data
  const level = useLevel()
  const [place, setPlace] = usePlace()
  const [theme] = useThemePref()
  const { hidden } = useHideAmounts()
  const repo = useRepo()
  const [signingOut, setSigningOut] = useState<{ unsent: number } | null>(null)

  const askSignOut = async () => {
    if (!isOfflineRepo(repo)) return setSigningOut({ unsent: 0 })
    if (repo.pendingCount() > 0 && navigator.onLine) await repo.flush().catch(() => {}) // ลองส่งที่ค้างให้ก่อน
    setSigningOut({ unsent: repo.pendingCount() })
  }
  const noWage = profile ? !hasWage(profile) : false
  const income = noWage ? 'ยังไม่ได้ใส่' : profile && !hidden ? formatAmountInput(salaryForDate(profile, todayISO())) + (profile.payType === 'daily' ? ' / วัน' : '') : ''
  const deductions = profile ? deductionCount(deductionsForCycle(profile, profileCycleFor(profile, todayISO()))) : 0

  return (
    <div className="mx-auto flex flex-col gap-4 duo:max-w-xl">
      <h1 className="text-[26px] leading-snug font-bold">ฉัน</h1>

      <Link to="/level" className="flex items-center gap-4 rounded-[24px] border border-line bg-card p-[18px]">
        <LevelRing size={84} stroke={7} progress={level?.progress ?? 0}>
          <MyAvatar size={66} />
        </LevelRing>
        <span className="min-w-0 flex-1">
          <b className="block text-xl break-words">{profile?.displayName}</b>
          {level && (
            <>
              <span className="block text-base">
                Lv.{level.level} {titleFor(level.name, place)}
              </span>
              <span className="block text-[15px] text-ink-muted">{level.points.toLocaleString('en-US')} แต้ม · ดูเส้นทาง</span>
            </>
          )}
        </span>
        <IconChevronRight className="shrink-0 text-ink-muted" />
      </Link>

      <Card className="flex flex-col gap-2.5 rounded-[24px] px-[18px] pt-3.5 pb-4">
        <p className="font-semibold" aria-hidden="true">
          ฉากหน้าหลัก
        </p>
        <div className="flex">
          <ChoiceButtons<Place>
            label="ฉากหน้าหลัก"
            value={place}
            onChange={setPlace}
            options={[
              { value: 'factory', label: 'โรงงาน' },
              { value: 'office', label: 'ออฟฟิศ' },
            ]}
          />
        </div>
      </Card>

      <Card className="rounded-[24px] px-[18px] py-1">
        <Item to="/settings/income" value={income}>รายได้และรอบเงินเดือน</Item>
        <Item to="/settings/deductions" value={noWage ? 'ใส่เงินเดือนก่อน' : deductions > 0 ? `${deductions} รายการ` : 'ยังไม่ได้ตั้ง'}>รายการหัก</Item>
        <Item to="/settings/profile" value="ชื่อ วันเกิด เพศ">ข้อมูลของฉัน</Item>
        <Item to="/settings/avatar?from=settings">รูปโปรไฟล์</Item>
        <Item to="/settings/look" value={THEME_TEXT[theme]}>หน้าตาแอป</Item>
        <Item to="/settings/help">วิธีใช้</Item>
        <Item to="/privacy">ความเป็นส่วนตัว</Item>
        <Item to="/settings/delete-account">ลบบัญชี</Item>
      </Card>

      <button type="button" onClick={askSignOut} className="h-13 rounded-2xl border-[1.5px] border-danger font-semibold text-danger">
        {user?.isGuest ? 'ออกจากโหมดทดลอง' : 'ออกจากระบบ'}
      </button>
      <p className="text-center text-sm break-all text-ink-muted">{user?.isGuest ? 'โหมดทดลอง ข้อมูลเก็บในเครื่องนี้' : user?.email}</p>

      {signingOut && (
        <SignOutSheet isGuest={user?.isGuest ?? false} unsent={signingOut.unsent} onSignOut={signOut} onClose={() => setSigningOut(null)} />
      )}
    </div>
  )
}

function Item({ to, value, children }: { to: string; value?: string; children: ReactNode }) {
  return (
    <Link to={to} className="flex min-h-[58px] items-center gap-2.5 border-t border-divider first:border-t-0">
      <span className="flex-1">{children}</span>
      {value && <span className="text-[15px] text-ink-muted">{value}</span>}
      <IconChevronRight size={18} className="shrink-0 text-ink-muted" />
    </Link>
  )
}
