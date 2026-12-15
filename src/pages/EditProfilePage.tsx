import { useNavigate } from 'react-router'
import PageHead from '../components/PageHead'
import { PageSkeleton } from '../components/Skeleton'
import { useDataActions, useProfileQuery } from '../data/queries'
import PersonForm from '../features/profile/PersonForm'

/** ฉัน › ข้อมูลของฉัน */
export default function EditProfilePage() {
  const navigate = useNavigate()
  const { saveProfile } = useDataActions()
  const profile = useProfileQuery().data

  return (
    <main className="mx-auto flex max-w-md pad:max-w-xl pad:pt-10 flex-col gap-4 px-[18px] pt-[18px]">
      <PageHead to="/settings" back="กลับไปหน้าฉัน" title="ข้อมูลของฉัน" />
      {profile ? (
        <PersonForm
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
