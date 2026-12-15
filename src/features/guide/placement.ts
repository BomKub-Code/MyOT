/** วางกล่องข้อความของไกด์ให้ไม่ทับส่วนที่ชี้ ใช้ได้ทุกขนาดจอ */
export type Box = { x: number; y: number; w: number; h: number; vw: number; vh: number }
export type Side = 'below' | 'above' | 'right' | 'left'
export type Placement = { side: Side; left: number; top: number; arrow: number }

export const PAD = 8 // ขอบสว่างรอบส่วนที่ชี้
export const GAP = 22
export const EDGE = 12

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, Math.max(min, max)))

/** มือถือ: เต็มความกว้างจอ · จอกว้าง: กล่องเล็กพอจะวางข้าง ๆ ได้ */
export const bubbleWidth = (vw: number) => (vw < 720 ? Math.min(vw - 32, 416) : 340)

/**
 * ลำดับ: ด้านที่อยากได้ (บน/ล่าง) → อีกด้าน → ข้างขวา/ซ้าย → ไม่มีที่พอ ให้ชิดขอบจอ (อาจทับบางส่วน)
 * arrow = ตำแหน่งลูกศรตามแนวขอบกล่อง ให้ชี้ตรงจุดที่ต้องกด (aim 0–1 ของความกว้างส่วนที่ชี้)
 */
export function placeBubble(b: Box, width: number, height: number, prefer: 'below' | 'above', aim = 0.5): Placement {
  const fits: Record<Side, boolean> = {
    below: b.y + b.h + GAP + height + EDGE <= b.vh,
    above: b.y - GAP - height >= EDGE,
    right: b.x + b.w + GAP + width + EDGE <= b.vw,
    left: b.x - GAP - width >= EDGE,
  }
  const order: Side[] = prefer === 'below' ? ['below', 'above', 'right', 'left'] : ['above', 'below', 'right', 'left']
  const side = order.find((s) => fits[s]) ?? prefer

  if (side === 'right' || side === 'left') {
    const top = clamp(b.y + b.h / 2 - height / 2, EDGE, b.vh - height - EDGE)
    return {
      side,
      left: side === 'right' ? b.x + b.w + GAP : b.x - GAP - width,
      top,
      arrow: clamp(b.y + b.h / 2 - top, 28, height - 28),
    }
  }
  const aimX = b.x + b.w * aim
  const left = clamp(b.x + b.w / 2 - width / 2, EDGE, b.vw - width - EDGE)
  const top = side === 'below' ? Math.min(b.y + b.h + GAP, b.vh - height - EDGE) : b.y - GAP - height
  return { side, left, top: Math.max(EDGE, top), arrow: clamp(aimX - left, 28, width - 28) }
}
