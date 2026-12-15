import { useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { IconChevronLeft } from '../components/icons'
import { Card, PrimaryButton, Segmented, Spinner } from '../components/ui'
import { PageSkeleton } from '../components/Skeleton'
import { NetworkError } from '../data/errors'
import { useAvatarImageQuery, useDataActions, useProfileQuery } from '../data/queries'
import { AVATAR_COLORS, parseAvatar, type Avatar, type AvatarKind } from '../domain/avatar'
import type { Profile } from '../domain/types'
import AvatarView from '../features/avatar/AvatarView'
import { ImageError, squeezeImage } from '../lib/squeezeImage'

/** เลือกรูปโปรไฟล์ เปิดจากหน้า Level หรือตั้งค่า (?from=settings) */
export default function AvatarPage() {
  const profile = useProfileQuery().data
  const saved = parseAvatar(profile?.avatar)
  const image = useAvatarImageQuery(saved.kind === 'photo').data
  const back = useSearchParams()[0].get('from') === 'settings' ? '/settings' : '/level'
  // รอรูปเดิมก่อน ฟอร์มจะได้เริ่มด้วยค่าที่ถูก
  const ready = profile && (saved.kind !== 'photo' || image !== undefined)

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-4 pad:max-w-xl pad:pt-10">
      <header className="flex flex-col gap-1 px-1">
        <Link to={back} className="btn-tap mb-2 flex min-h-11 items-center gap-1 self-start rounded-full pr-4 pl-2.5">
          <IconChevronLeft />
          กลับ
        </Link>
        <h1 className="text-[26px] leading-snug font-bold">รูปโปรไฟล์</h1>
      </header>
      {ready ? <AvatarForm profile={profile} saved={saved} savedImage={image ?? null} back={back} /> : <PageSkeleton cards={[200, 110]} />}
    </main>
  )
}

function AvatarForm({ profile, saved, savedImage, back }: { profile: Profile; saved: Avatar; savedImage: string | null; back: string }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { saveAvatar } = useDataActions()
  const fileRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(saved)
  const [image, setImage] = useState(savedImage)
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const kinds: { value: AvatarKind; label: string }[] = [
    { value: 'face', label: 'ตัวละคร' },
    { value: 'letter', label: 'ตัวอักษร' },
    ...(user?.photoUrl ? [{ value: 'google' as const, label: 'รูปจาก Google' }] : []),
    { value: 'photo', label: 'อัปโหลดรูป' },
  ]

  const choose = (kind: AvatarKind) => {
    setError(null)
    setDraft((d) => ({ ...d, kind }))
  }

  const pickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // เลือกรูปเดิมซ้ำได้
    if (!file) return
    setBusy('reading')
    setError(null)
    try {
      setImage(await squeezeImage(file))
    } catch (err) {
      setError(err instanceof ImageError ? err.message : 'เปิดรูปนี้ไม่ได้ ลองรูปอื่น')
    } finally {
      setBusy(null)
    }
  }

  const needPhoto = draft.kind === 'photo' && !image
  const save = async () => {
    setBusy('saving')
    setError(null)
    try {
      await saveAvatar(profile, draft, draft.kind === 'photo' ? image : null)
      navigate(back, { replace: true })
    } catch (err) {
      setError(err instanceof NetworkError ? 'ต้องต่อเน็ตก่อนจึงจะเปลี่ยนรูปได้' : 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง')
      setBusy(null)
    }
  }

  return (
    <>
      <div className="flex flex-col items-center gap-2 py-1.5">
        <span className="rounded-full border-[6px] border-line-strong">
          <AvatarView avatar={draft} name={profile.displayName} image={image} googleUrl={user?.photoUrl} size={136} />
        </span>
        <p className="text-lg font-bold break-words">{profile.displayName}</p>
      </div>

      <Segmented label="แบบรูป" options={kinds} value={draft.kind} onChange={choose} grid={kinds.length === 4} />

      {(draft.kind === 'face' || draft.kind === 'letter') && (
        <Card className="animate-rise-in flex flex-col gap-2.5 rounded-[20px] px-[18px] py-4">
          <h2 id="avatar-color" className="font-semibold">
            สีพื้นหลัง
          </h2>
          <div role="radiogroup" aria-labelledby="avatar-color" className="flex flex-wrap gap-2">
            {AVATAR_COLORS.map((c) => {
              const on = c.id === draft.color
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={c.label}
                  onClick={() => setDraft((d) => ({ ...d, color: c.id }))}
                  style={{ background: c.hex }}
                  className={`flex size-11 items-center justify-center rounded-full text-[#2F3437] ${on ? 'border-[3px] border-ink' : 'border-[1.5px] border-icon'}`}
                >
                  {on && (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
        </Card>
      )}

      {draft.kind === 'google' && (
        <p className="animate-rise-in rounded-2xl bg-sage-25 px-4 py-3 text-[15px] text-ink-3">ใช้รูปจากบัญชี Google ของคุณ ถ้าเปลี่ยนรูปใน Google รูปนี้จะเปลี่ยนตามหลังเข้าสู่ระบบใหม่</p>
      )}

      {draft.kind === 'photo' && (
        <div className="animate-rise-in flex flex-col gap-2.5">
          <input ref={fileRef} type="file" accept="image/*" onChange={pickFile} className="sr-only" tabIndex={-1} aria-hidden="true" />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy !== null} className="btn-tap h-13 rounded-2xl">
            {busy === 'reading' ? 'กำลังย่อรูป…' : image ? 'เลือกรูปอื่น' : 'เลือกรูปจากเครื่อง'}
          </button>
          <p className="px-1 text-sm leading-relaxed text-ink-muted">
            แอปตัดตรงกลางรูปและย่อให้เล็กในเครื่องก่อนส่ง ไม่เปลืองเน็ต และไม่ส่งตำแหน่งที่ถ่ายไปด้วย
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-2xl border border-danger-line bg-danger-tint px-4 py-3 text-[15px] text-danger">
          {error}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 bg-paper/95 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        <PrimaryButton onClick={save} disabled={busy !== null || needPhoto} aria-busy={busy === 'saving'}>
          {busy === 'saving' && <Spinner />}
          {busy === 'saving' ? 'กำลังบันทึก…' : needPhoto ? 'เลือกรูปก่อน' : 'ใช้รูปนี้'}
        </PrimaryButton>
      </div>
    </>
  )
}
