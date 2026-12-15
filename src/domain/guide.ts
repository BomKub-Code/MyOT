import type { DailyMode } from './dailyDay'
import type { DayStatus, PayType } from './types'

/** ไกด์ครั้งแรกในหน้าบันทึก: 1 เลือกแบบวัน → 2 ใส่ชั่วโมง → 3 กดบันทึก */
export type GuideStep = 1 | 2 | 3

/** วันที่ไม่มีช่องชั่วโมง (ลา / รายวันหยุด) ข้ามขั้นใส่ชั่วโมง */
export const guideSteps = (noHours: boolean): GuideStep[] => (noHours ? [1, 3] : [1, 2, 3])

export function nextStep(step: GuideStep, noHours: boolean): GuideStep {
  return step === 1 && !noHours ? 2 : 3
}
export function prevStep(step: GuideStep, noHours: boolean): GuideStep {
  return step === 3 && !noHours ? 2 : 1
}

/** ข้อความขั้นใส่ชั่วโมง บอกว่าต้องใส่ช่องไหนตามแบบการจ่ายและแบบวันที่เลือก */
export function hoursGuide(payType: PayType | undefined, day: DayStatus | DailyMode): { title: string; body: string } {
  if (payType === 'daily' && day === 'holiday') {
    return {
      title: 'ใส่ชั่วโมงที่ทำวันนี้',
      body: 'เวลาทำงานใส่ช่อง 2 เท่า ใส่ไว้ให้แล้ว 8 ชม. แก้ได้ ถ้าทำต่อหลังเลิกงาน ใส่ช่อง 3 เท่า',
    }
  }
  if (payType !== 'daily' && day === 'off') {
    return {
      title: 'วันนี้ไปทำงานกี่ชั่วโมง',
      body: 'ทำงานวันหยุดใส่ช่อง 1 เท่า ถ้าทำต่อหลังเลิกงาน ใส่ช่อง 3 เท่า ไม่ได้ไปก็ไม่ต้องใส่',
    }
  }
  return { title: 'ทำโอทีกี่ชั่วโมง', body: 'ทำต่อหลังเลิกงานวันปกติ ใส่ช่อง 1.5 เท่า กด\u00a0+ เพิ่มครั้งละ 30 นาที' }
}

/** ปุ่มไปต่อของขั้นใส่ชั่วโมง */
export function hoursCta(day: DayStatus | DailyMode, hasHours: boolean): string {
  if (hasHours) return 'ใส่แล้ว ไปต่อ'
  return day === 'off' ? 'ไม่ได้ไปทำงาน' : 'วันนี้ไม่มีโอที'
}
