import type { PayType } from './types'

/** ช่องชั่วโมงแต่ละเรท เรียงจากต่ำไปสูง */
export type RateKey = 'hours1' | 'hours15' | 'hours2' | 'hours3'
export const RATE_KEYS: RateKey[] = ['hours1', 'hours15', 'hours2', 'hours3']

export const RATE_INFO: Record<RateKey, { label: string; short: string; dot: string; tint: string }> = {
  hours1: { label: '1 เท่า', short: '1', dot: 'bg-rate-1', tint: 'bg-rate-1-tint' },
  hours15: { label: '1.5 เท่า', short: '1.5', dot: 'bg-rate-15', tint: 'bg-rate-15-tint' },
  hours2: { label: '2 เท่า', short: '2', dot: 'bg-rate-2', tint: 'bg-rate-2-tint' },
  hours3: { label: '3 เท่า', short: '3', dot: 'bg-rate-3', tint: 'bg-rate-3-tint' },
}

/**
 * เรทที่ใช้ตามกฎหมายแรงงาน:
 * - รายเดือน: ทำงานวันหยุด 1 เท่า (ได้เงินเดือนวันนั้นอยู่แล้ว), หลังเลิกงาน 1.5, โอทีวันหยุด 3
 * - รายวัน: ทำงานวันหยุด 2 เท่า (ไม่ได้ค่าแรงวันนั้น), หลังเลิกงาน 1.5, โอทีวันหยุด 3
 */
const USUAL: Record<PayType, RateKey[]> = {
  monthly: ['hours1', 'hours15', 'hours3'],
  daily: ['hours15', 'hours2', 'hours3'],
}

/** คำอธิบายใต้ชื่อเรท ตามแบบการจ่าย */
export function rateHint(key: RateKey, payType: PayType = 'monthly'): string {
  switch (key) {
    case 'hours1':
      return payType === 'monthly' ? 'ทำงานวันหยุด' : 'เรทปกติ'
    case 'hours15':
      return 'หลังเลิกงาน'
    case 'hours2':
      return payType === 'daily' ? 'ทำงานวันหยุด' : 'สองแรง'
    case 'hours3':
      return 'โอทีวันหยุด'
  }
}

export function isUsualRate(key: RateKey, payType: PayType = 'monthly'): boolean {
  return USUAL[payType].includes(key)
}

/**
 * เรทที่จะแสดง: เรทปกติของแบบการจ่าย + เรทอื่นที่มีชั่วโมงอยู่แล้ว (ไม่ซ่อนข้อมูลที่บันทึกไว้)
 * showAll = แสดงครบทุกเรท (สำหรับบริษัทที่จ่ายต่างจากกฎหมาย)
 */
export function visibleRates(
  payType: PayType = 'monthly',
  hours: Partial<Record<RateKey, number | undefined>> = {},
  showAll = false,
): RateKey[] {
  return RATE_KEYS.filter((k) => showAll || isUsualRate(k, payType) || (hours[k] ?? 0) > 0)
}
