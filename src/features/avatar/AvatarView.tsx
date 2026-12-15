import { useState } from 'react'
import face from '../../assets/face.webp'
import { useAuth } from '../../auth/useAuth'
import { useAvatarImageQuery, useProfileQuery } from '../../data/queries'
import { avatarHex, initialOf, parseAvatar, type Avatar } from '../../domain/avatar'

type Props = {
  avatar: Avatar
  name?: string | null
  image?: string | null // รูปที่อัปโหลด
  googleUrl?: string | null
  size: number
}

/** วงกลมรูปโปรไฟล์ (ตกแต่ง ไม่อ่านออกเสียง) · โหลดรูปไม่ได้ เช่น ไม่มีเน็ต จะใช้ตัวละครแทน */
export default function AvatarView({ avatar, name, image, googleUrl, size }: Props) {
  const src = avatar.kind === 'photo' ? image : avatar.kind === 'google' ? googleUrl : null
  const [broken, setBroken] = useState<string | null>(null)
  const photo = src && src !== broken ? src : null
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, background: avatarHex(avatar.color) }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full text-[#2F3437]"
    >
      {photo ? (
        <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(photo)} className="size-full object-cover" />
      ) : avatar.kind === 'letter' ? (
        <span style={{ fontSize: size * 0.46 }} className="leading-none font-bold">
          {initialOf(name)}
        </span>
      ) : (
        <img src={face} alt="" className="size-full mix-blend-multiply" />
      )}
    </span>
  )
}

/** รูปของผู้ใช้ที่ล็อกอินอยู่ */
export function MyAvatar({ size }: { size: number }) {
  const { user } = useAuth()
  const profile = useProfileQuery().data
  const avatar = parseAvatar(profile?.avatar)
  const image = useAvatarImageQuery(avatar.kind === 'photo').data
  return <AvatarView avatar={avatar} name={profile?.displayName} image={image} googleUrl={user?.photoUrl} size={size} />
}
