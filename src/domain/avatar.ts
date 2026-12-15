/**
 * รูปโปรไฟล์
 * - face    ตัวละคร MyOT บนพื้นสี (ค่าเริ่มต้น)
 * - letter  ตัวอักษรแรกของชื่อบนพื้นสี
 * - google  รูปจากบัญชี Google (ผู้ใช้ต้องเลือกเอง)
 * - photo   รูปที่อัปโหลด (ตัวรูปเก็บแยกในตาราง avatar_images)
 */
export const AVATAR_KINDS = ['face', 'letter', 'google', 'photo'] as const
export type AvatarKind = (typeof AVATAR_KINDS)[number]

/** พื้นอ่อนทุกสี ตัวอักษรเข้มอ่านชัดทั้งโหมดสว่างและมืด */
export const AVATAR_COLORS = [
  { id: 'dusk', label: 'เทาฟ้า', hex: '#C9D1E0' },
  { id: 'green', label: 'เขียว', hex: '#CFE3D6' },
  { id: 'blue', label: 'ฟ้า', hex: '#CFE0EC' },
  { id: 'purple', label: 'ม่วง', hex: '#DDD3EC' },
  { id: 'pink', label: 'ชมพู', hex: '#F0D3DB' },
  { id: 'yellow', label: 'เหลือง', hex: '#F2E3B8' },
  { id: 'white', label: 'ขาว', hex: '#FFFFFF' },
] as const
export type AvatarColor = (typeof AVATAR_COLORS)[number]['id']

export type Avatar = { kind: AvatarKind; color: AvatarColor }
export const DEFAULT_AVATAR: Avatar = { kind: 'face', color: 'dusk' }

/** ค่าจากฐานข้อมูลหรือเครื่อง: ไม่รู้จัก = ใช้ค่าเริ่มต้นของช่องนั้น */
export function parseAvatar(v: unknown): Avatar {
  const o = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>
  return {
    kind: AVATAR_KINDS.find((k) => k === o.kind) ?? DEFAULT_AVATAR.kind,
    color: AVATAR_COLORS.find((c) => c.id === o.color)?.id ?? DEFAULT_AVATAR.color,
  }
}

export const avatarHex = (color: AvatarColor): string => AVATAR_COLORS.find((c) => c.id === color)!.hex

/** ตัวอักษรแรกที่อ่านออก: ข้ามสระหน้า (เอก → อ, แป้ง → ป) */
export function initialOf(name: string | null | undefined): string {
  const s = (name ?? '').trim().replace(/^[เแโใไ]+/, '')
  return ([...s][0] ?? '?').toUpperCase()
}

/** ตัดกลางรูปเป็นสี่เหลี่ยมจัตุรัส */
export function centerSquare(width: number, height: number): { x: number; y: number; size: number } {
  const size = Math.min(width, height)
  return { x: Math.round((width - size) / 2), y: Math.round((height - size) / 2), size }
}
