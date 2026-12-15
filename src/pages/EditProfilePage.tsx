import { Link, useNavigate } from 'react-router'
import { IconChevronLeft } from '../components/icons'
import { PageSkeleton } from '../components/Skeleton'
import { useDataActions, useProfileQuery } from '../data/queries'
import NameAgeForm from '../features/profile/NameAgeForm'

/** ตั้งค่า › แก้ไขชื่อและอายุ */
export default function EditProfilePage() {
  const navigate = useNavigate()
  const { saveProfile } = useDataActions()
  const profile = useProfileQuery().data

  return (
    <main className="mx-auto flex max-w-md pad:max-w-xl pad:pt-10 flex-col gap-4 px-4 pt-4">
      <header className="flex flex-col gap-1 px-1">
        <Link to="/settings" className="btn-tap mb-2 flex min-h-11 items-center gap-1 self-start rounded-full pr-4 pl-2.5">
          <IconChevronLeft />
          ตั้งค่า
        </Link>
        <h1 className="text-[26px] leading-snug font-bold">ข้อมูลของคุณ</h1>
      </header>
      {profile ? (
        <NameAgeForm
          initial={profile}
          submitLabel="บันทึกการแก้ไข"
          onSubmit={async (v) => {
            await saveProfile({ ...profile, ...v })
            navigate('/settings', { replace: true })
          }}
        />
      ) : (
        <PageSkeleton cards={[130, 130]} />
      )}
    </main>
  )
}
