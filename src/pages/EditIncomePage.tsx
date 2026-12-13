import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { IconChevronLeft } from '../components/icons'
import { useRepo } from '../data/useRepo'
import type { IncomeItem, Profile } from '../domain/types'
import IncomeForm, { type IncomeFormValue } from '../features/income/IncomeForm'

/** ฟีเจอร์ 6: แก้ไขรายได้ ใช้ฟอร์มเดียวกับหน้าตั้งค่าครั้งแรก */
export default function EditIncomePage() {
  const repo = useRepo()
  const navigate = useNavigate()
  const [data, setData] = useState<{ profile: Profile; items: IncomeItem[] } | null>(null)

  useEffect(() => {
    let alive = true
    Promise.all([repo.getProfile(), repo.listIncomeItems()]).then(([profile, items]) => {
      if (alive && profile) setData({ profile, items })
    })
    return () => {
      alive = false
    }
  }, [repo])

  const handleSubmit = async ({ profile, items }: IncomeFormValue) => {
    await repo.saveProfile(profile)
    await repo.replaceIncomeItems(items)
    navigate('/settings', { replace: true })
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-4">
      <header className="flex flex-col gap-1 px-1">
        <Link to="/settings" className="-ml-1.5 flex min-h-11 items-center gap-1 self-start font-semibold text-sage-600">
          <IconChevronLeft />
          ตั้งค่า
        </Link>
        <h1 className="text-[26px] leading-snug font-bold">แก้ไขรายได้</h1>
        <p className="text-sm leading-relaxed text-ink-muted">
          ค่าที่แก้จะใช้คำนวณทุกรอบ รวมถึงรอบที่ผ่านมาแล้วด้วย
        </p>
      </header>
      {data ? (
        <IncomeForm
          initialProfile={data.profile}
          initialItems={data.items}
          submitLabel="บันทึกการแก้ไข"
          onSubmit={handleSubmit}
        />
      ) : (
        <p className="py-10 text-center text-ink-muted">กำลังโหลด…</p>
      )}
    </main>
  )
}
