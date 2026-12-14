import { addTransitionType, startTransition } from 'react'

export type NavDirection = 'forward' | 'back'

/**
 * บอก <ViewTransition> ว่าการเปลี่ยนหน้าครั้งนี้ไปทางไหน (ใช้เลือกแอนิเมชันเลื่อนซ้าย/ขวา)
 * ถ้าเบราว์เซอร์ไม่รองรับ View Transitions ก็แค่เปลี่ยนหน้าตามปกติ
 */
export function withDirection(direction: NavDirection, navigate: () => void) {
  startTransition(() => {
    addTransitionType(direction === 'forward' ? 'slide-forward' : 'slide-back')
    navigate()
  })
}

/** class ของ <ViewTransition> ตามชนิดการเปลี่ยนหน้า */
export const PAGE_TRANSITION = {
  'slide-forward': 'slide-forward',
  'slide-back': 'slide-back',
  default: 'page',
} as const
