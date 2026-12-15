import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { Card, ChoiceButtons } from '../components/ui'
import { Bone } from '../components/Skeleton'
import { useIncomeItemsQuery, useProfileQuery } from '../data/queries'
import { isOfflineRepo, useRepo } from '../data/useRepo'
import { MyAvatar } from '../features/avatar/AvatarView'
import SignOutSheet from '../features/profile/SignOutSheet'
import { todayISO } from '../domain/dates'
import { formatAmountInput } from '../domain/number'
import { ageFromBirthYear } from '../domain/person'
import { RATE_INFO, visibleRates } from '../domain/rates'
import { salaryForDate } from '../domain/salary'
import { ACCENT_OPTIONS, useAccent, useThemePref, type ThemePref } from '../lib/theme'

const dayText = (day: number | null, prefix: string) => (day ? `${prefix}วันที่ ${day}` : `${prefix}สิ้นเดือน`)

/** ฟีเจอร์ 6: ตั้งค่า */
export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const profile = useProfileQuery().data
  const items = useIncomeItemsQuery().data
  const data = profile && items ? { profile, items } : null
  const [theme, setTheme] = useThemePref()
  const [accent, setAccent] = useAccent()

  const repo = useRepo()
  const [signingOut, setSigningOut] = useState<{ unsent: number } | null>(null)

  const askSignOut = async () => {
    if (!isOfflineRepo(repo)) return setSigningOut({ unsent: 0 })
    if (repo.pendingCount() > 0 && navigator.onLine) await repo.flush().catch(() => {}) // ลองส่งที่ค้างให้ก่อน
    setSigningOut({ unsent: repo.pendingCount() })
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="px-1 text-[26px] leading-snug font-bold">ตั้งค่า</h1>

      <div className="flex flex-col gap-4 duo:grid duo:grid-cols-2 duo:items-start duo:gap-5">
      <div className="flex flex-col gap-4">
      <Section title="ข้อมูลของคุณ">
        {data && (
          <>
            <div className="flex min-h-[60px] items-center justify-between gap-3">
              <span>รูปโปรไฟล์</span>
              <MyAvatar size={44} />
            </div>
            <Row label="ชื่อ" value={data.profile.displayName ?? '-'} />
            <Row label="อายุ" value={data.profile.birthYear ? `${ageFromBirthYear(data.profile.birthYear)} ปี` : 'ไม่ระบุ'} />
          </>
        )}
        <EditLink to="/settings/avatar?from=settings">เปลี่ยนรูปโปรไฟล์</EditLink>
        <EditLink to="/settings/profile">แก้ไขชื่อและอายุ</EditLink>
      </Section>

      <Section title="รายได้">
        {data ? (
          <>
            <Row
              label={data.profile.payType === 'daily' ? 'ค่าแรงรายวัน' : 'เงินเดือน'}
              value={`${formatAmountInput(salaryForDate(data.profile, todayISO()))} บาท${data.profile.payType === 'daily' ? '/วัน' : ''}`}
            />
            {data.items.map((it) => (
              <Row key={it.id} label={it.name} value={`${formatAmountInput(it.amount)} บาท/${it.perDay ? 'วัน' : 'เดือน'}`} />
            ))}
          </>
        ) : (
          <div aria-busy="true" aria-label="กำลังโหลด" className="flex flex-col gap-3 py-3.5">
            <Bone className="h-5 w-full" />
            <Bone className="h-5 w-4/5" />
            <Bone className="h-5 w-3/5" />
          </div>
        )}
        <EditLink to="/settings/income">แก้ไขรายได้และรอบเงินเดือน</EditLink>
      </Section>

      <Section title="รอบเงินเดือนและโอที">
        {data && (
          <>
            <Row label="รอบตัดเงินเดือน" value={dayText(data.profile.cutoffDay, 'ตัด')} />
            <Row label="วันจ่ายเงินเดือน" value={dayText(data.profile.payday, 'จ่าย')} />
            <Row label="วันทำงานปกติ" value={data.profile.workWeek === 'mon-sat' ? 'จันทร์–เสาร์' : 'จันทร์–ศุกร์'} />
          </>
        )}
        <div className="flex min-h-14 items-center gap-2">
          <span className="flex flex-1 flex-col">
            <span>เรท OT</span>
            <span className="text-[13px] text-ink-muted">
              ตามกฎหมายแรงงาน{data ? ` · ${data.profile.payType === 'daily' ? 'รายวัน' : 'รายเดือน'}` : ''}
            </span>
          </span>
          <span className="flex gap-1.5 text-[13px] font-semibold">
            {visibleRates(data?.profile.payType).map((k) => (
              <span key={k} className={`rounded-lg px-2 py-0.5 ${RATE_INFO[k].tint}`}>
                {RATE_INFO[k].short}
              </span>
            ))}
          </span>
        </div>
      </Section>

      </div>

      <div className="flex flex-col gap-4">
      <Section title="การแสดงผล">
        <div className="flex flex-col gap-2 py-3.5">
          <span>โหมดสี</span>
          <div className="flex">
            <ChoiceButtons<ThemePref>
              label="โหมดสี"
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'system', label: 'ตามเครื่อง' },
                { value: 'light', label: 'สว่าง' },
                { value: 'dark', label: 'มืด' },
              ]}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 py-3.5">
          <span id="accent-title">
            สีหลัก <span className="text-[13px] text-ink-muted">· {ACCENT_OPTIONS.find((o) => o.value === accent)?.label}</span>
          </span>
          <div role="radiogroup" aria-labelledby="accent-title" className="flex flex-wrap gap-x-3 gap-y-1">
            {ACCENT_OPTIONS.map((o) => {
              const selected = o.value === accent
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={o.label}
                  onClick={() => setAccent(o.value)}
                  className={`flex size-12 items-center justify-center rounded-full border-2 ${
                    selected ? 'border-ink' : 'border-transparent'
                  }`}
                >
                  <span
                    className={`flex size-9 items-center justify-center rounded-full text-white ${selected ? 'animate-pop' : ''}`}
                    style={{ background: o.swatch }}
                  >
                    {selected && (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </Section>

      <Section title="ช่วยเหลือ">
        <EditLink to="/settings/help" icon={<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7" /><path d="M12 16.8v.1" /></>}>
          วิธีใช้และคำถามที่เจอบ่อย
        </EditLink>
        <EditLink to="/privacy" icon={<><path d="M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6z" /><path d="M9 12l2.2 2.2L15.2 10" /></>}>
          นโยบายความเป็นส่วนตัว
        </EditLink>
      </Section>

      <Section title="บัญชี">
        <Row
          label={user?.isGuest ? 'โหมดทดลอง' : 'บัญชี Google'}
          value={user?.isGuest ? 'ข้อมูลเก็บในเครื่องนี้' : (user?.email ?? '')}
        />
      </Section>

      <button
        type="button"
        onClick={askSignOut}
        className="flex h-13 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-danger bg-card font-semibold text-danger"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
          <path d="M10 16l-4-4 4-4" />
          <path d="M6 12h10" />
        </svg>
        {user?.isGuest ? 'ออกจากโหมดทดลอง' : 'ออกจากระบบ'}
      </button>

      <Link to="/settings/delete-account" className="flex min-h-11 items-center justify-center text-sm text-ink-muted underline underline-offset-2">
        ลบบัญชีและข้อมูลทั้งหมด
      </Link>
      </div>
      </div>

      {signingOut && (
        <SignOutSheet isGuest={user?.isGuest ?? false} unsent={signingOut.unsent} onSignOut={signOut} onClose={() => setSigningOut(null)} />
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-semibold text-ink-soft">{title}</h2>
      <Card className="rounded-[20px] px-4 [&>*:not(:last-child)]:border-b [&>*:not(:last-child)]:border-divider">
        {children}
      </Card>
    </section>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-[50px] items-center justify-between gap-3">
      <span className="min-w-0 truncate">{label}</span>
      <span className="max-w-[65%] shrink-0 truncate font-semibold">{value}</span>
    </div>
  )
}

function EditLink({ to, icon, children }: { to: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="py-3">
    <Link to={to} className="btn-tap flex min-h-12 items-center gap-2 rounded-xl px-3.5">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {icon ?? <path d="M16 4.5a2 2 0 0 1 3 3L8 18.5l-4 1 1-4z" />}
      </svg>
      <span className="flex-1">{children}</span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </Link>
    </div>
  )
}
