import { describe, expect, it } from 'vitest'
import { formatThaiDate, daysBetween } from './dates'
import { cycleFor, cycleWeeks, entryOtAmount, hourlyRate, paydayFor, summarizeCycle, unrecordedWeekdays, defaultStatusFor, getsDailyWage } from './pay'
import type { OtEntry } from './types'

const entry = (workDate: string, h: Partial<OtEntry> = {}): OtEntry => ({
  workDate, status: 'work', hours15: 0, hours1: 0, hours3: 0, note: '', ...h,
})

describe('ค่าแรงและ OT', () => {
  it('เงินเดือน 18,000 → ชั่วโมงละ 75 บาท', () => {
    expect(hourlyRate(18000)).toBe(75)
  })
  it('วันทำงาน OT 1.5 เท่า 2 ชม. = 225 บาท', () => {
    expect(entryOtAmount(entry('2026-12-18', { hours15: 2 }), 75)).toBe(225)
  })
  it('วันหยุด 8 + 3 ชม. = 1,275 บาท', () => {
    expect(entryOtAmount(entry('2026-12-19', { status: 'off', hours1: 8, hours3: 3 }), 75)).toBe(1275)
  })
  it('วันลาไม่มี OT', () => {
    expect(entryOtAmount(entry('2026-12-30', { status: 'leave', hours15: 2 }), 75)).toBe(0)
  })
})

describe('รอบเงินเดือน', () => {
  it('ตัดรอบสิ้นเดือน', () => {
    expect(cycleFor('2026-12-18', null)).toEqual({ start: '2026-12-01', end: '2026-12-31', year: 2026, month: 12 })
  })
  it('ตัดรอบวันที่ 20: วันที่ 18 ธ.ค. อยู่รอบ 21 พ.ย. – 20 ธ.ค.', () => {
    expect(cycleFor('2026-12-18', 20)).toEqual({ start: '2026-11-21', end: '2026-12-20', year: 2026, month: 12 })
  })
  it('ตัดรอบวันที่ 20: วันที่ 21 ธ.ค. เริ่มรอบ ม.ค. ปีถัดไป', () => {
    expect(cycleFor('2026-12-21', 20)).toEqual({ start: '2026-12-21', end: '2027-01-20', year: 2027, month: 1 })
  })
  it('ตัดรอบวันที่ 28 ในเดือน ก.พ.', () => {
    expect(cycleFor('2027-03-01', 28)).toEqual({ start: '2027-03-01', end: '2027-03-28', year: 2027, month: 3 })
  })
  it('จ่ายสิ้นเดือน → 31 ธ.ค.', () => {
    expect(paydayFor(cycleFor('2026-12-18', 20), { cutoffDay: 20, payday: null })).toBe('2026-12-31')
  })
  it('ตัดรอบ 20 จ่ายวันที่ 25 → 25 ธ.ค.', () => {
    expect(paydayFor(cycleFor('2026-12-18', 20), { cutoffDay: 20, payday: 25 })).toBe('2026-12-25')
  })
  it('ตัดรอบ 20 จ่ายวันที่ 5 → 5 ม.ค. ปีถัดไป', () => {
    expect(paydayFor(cycleFor('2026-12-18', 20), { cutoffDay: 20, payday: 5 })).toBe('2027-01-05')
  })
  it('จาก 18 ธ.ค. ถึง 31 ธ.ค. อีก 13 วัน', () => {
    expect(daysBetween('2026-12-18', '2026-12-31')).toBe(13)
  })
  it('แบ่งรอบ 21 พ.ย. – 20 ธ.ค. เป็น 5 ช่วง', () => {
    const weeks = cycleWeeks(cycleFor('2026-12-18', 20))
    expect(weeks.map((w) => `${w.start}/${w.end}`)).toEqual([
      '2026-11-21/2026-11-27', '2026-11-28/2026-12-04', '2026-12-05/2026-12-11',
      '2026-12-12/2026-12-18', '2026-12-19/2026-12-20',
    ])
  })
})

describe('สรุปรอบ (ตรงกับตัวเลขในแบบร่าง)', () => {
  it('รวม OT 6,900 และรายได้รวม 26,640', () => {
    const weekdays = ['01', '02', '03', '04', '07', '08', '09', '10'].map((d) => entry(`2026-12-${d}`, { hours15: 2 }))
    const weekends = ['05', '06', '12', '13'].map((d) => entry(`2026-12-${d}`, { status: 'off', hours1: 8, hours3: 3 }))
    const s = summarizeCycle(
      { salary: 18000, cutoffDay: 20, payday: null },
      [
        { id: 'a', name: 'ค่าความรู้', amount: 1000, perDay: false, sortOrder: 0 },
        { id: 'b', name: 'ค่าอาหาร', amount: 20, perDay: true, sortOrder: 1 },
        { id: 'c', name: 'เบี้ยขยัน', amount: 500, perDay: false, sortOrder: 2 },
      ],
      [...weekdays, ...weekends],
      cycleFor('2026-12-18', 20),
    )
    expect(s.hours).toEqual({ hours15: 16, hours1: 32, hours2: 0, hours3: 12 })
    expect(s.ot).toEqual({ hours15: 1800, hours1: 2400, hours2: 0, hours3: 2700, total: 6900 })
    expect(s.workedDays).toBe(12)
    expect(s.items[1]).toMatchObject({ name: 'ค่าอาหาร', amount: 240, days: 12 })
    expect(s.total).toBe(26640)
  })
})

describe('เรท 2 เท่า (สองแรง)', () => {
  it('ชั่วโมง × ค่าแรงต่อชั่วโมง × 2 และรวมในสรุปรอบ', () => {
    expect(entryOtAmount(entry('2026-12-19', { status: 'off', hours2: 8 }), 50)).toBe(800)
    const s = summarizeCycle(
      { payType: 'daily', salary: 400, cutoffDay: 20, payday: null },
      [],
      [entry('2026-12-06', { status: 'off', hours2: 8, hours3: 2 })],
      cycleFor('2026-12-18', 20),
    )
    expect(s.hours.hours2).toBe(8)
    expect(s.ot).toEqual({ hours15: 0, hours1: 0, hours2: 800, hours3: 300, total: 1100 })
    expect(s.paidDays).toBe(0) // วันหยุดไม่ได้ค่าแรงรายวัน ได้เป็น OT แทน
  })

  it('ข้อมูลเก่าที่ไม่มีช่อง hours2 นับเป็น 0', () => {
    const old = { workDate: '2026-12-01', status: 'work' as const, hours15: 2, hours1: 0, hours3: 0, note: '' }
    expect(entryOtAmount(old, 75)).toBe(225)
  })
})

describe('ค่าแรงรายวัน', () => {
  it('ค่าแรงต่อชั่วโมง = ค่าแรงต่อวัน ÷ 8', () => {
    expect(hourlyRate(400, 'daily')).toBe(50)
    expect(hourlyRate(18000, 'monthly')).toBe(75)
  })

  it('ได้ค่าแรงเฉพาะวันทำงาน ลาและวันหยุดไม่ได้ ชั่วโมงวันหยุดคิดเป็น OT', () => {
    const work = ['01', '02', '03'].map((d) => entry(`2026-12-${d}`, { hours15: 2 }))
    const leave = entry('2026-12-04', { status: 'leave' })
    const off = entry('2026-12-05', { status: 'off', hours1: 8 })
    const s = summarizeCycle(
      { payType: 'daily', salary: 400, cutoffDay: 20, payday: null },
      [{ id: 'b', name: 'ค่าอาหาร', amount: 20, perDay: true, sortOrder: 0 }],
      [...work, leave, off],
      cycleFor('2026-12-18', 20),
    )
    expect(s.payType).toBe('daily')
    expect(s.wage).toBe(400)
    expect(s.paidDays).toBe(3)
    expect(s.salary).toBe(1200)
    expect(s.rate).toBe(50)
    expect(s.ot).toEqual({ hours15: 450, hours1: 400, hours2: 0, hours3: 0, total: 850 })
    expect(s.items[0]).toMatchObject({ amount: 80, days: 4 }) // วันหยุดที่มาทำงานได้ค่าอาหารด้วย
    expect(s.total).toBe(1200 + 80 + 850)
  })
})

describe('รายวัน: วันธรรมดาที่ยังไม่บันทึกนับเป็นวันทำงาน', () => {
  const daily = { payType: 'daily' as const, salary: 800, cutoffDay: null, payday: 10 }
  const dec = cycleFor('2026-12-14', null) // 1–31 ธ.ค. 2569 (1 ธ.ค. = อังคาร)

  it('ยังไม่บันทึกเลย: นับ จ.–ศ. ตั้งแต่ต้นรอบถึงเมื่อวาน', () => {
    // 1–14 ธ.ค.: อ.1 พ.2 พฤ.3 ศ.4 | จ.7–ศ.11 | จ.14 = 10 วัน
    expect(unrecordedWeekdays(dec, [], '2026-12-15')).toBe(10) // วันนี้ (15) ยังไม่นับจนกว่าจะลง
    expect(unrecordedWeekdays(dec, [], '2026-12-14')).toBe(9)
    const s = summarizeCycle(daily, [], [], dec, '2026-12-15')
    expect(s).toMatchObject({ assumedDays: 10, paidDays: 10, salary: 8000 })
  })

  it('วันที่บันทึกแล้วใช้ตามที่บันทึก: ลาและวันหยุดไม่ได้ วันทำงานไม่นับซ้ำ', () => {
    const entries = [
      entry('2026-12-01', { hours15: 2 }), // ทำงาน มี OT
      entry('2026-12-02', { status: 'leave' }), // ลา
      entry('2026-12-03', { status: 'off' }), // หยุด (เช่น วันหยุดบริษัท)
      entry('2026-12-05', { status: 'off', hours2: 8 }), // เสาร์ มาทำ 2 เท่า
    ]
    const s = summarizeCycle(daily, [], entries, dec, '2026-12-15')
    expect(s.assumedDays).toBe(7) // 10 - 3 วันธรรมดาที่บันทึกแล้ว
    expect(s.paidDays).toBe(8) // 7 + วันที่ 1
    expect(s.salary).toBe(6400)
  })

  it('รายได้ต่อวัน (เช่น ค่าอาหาร) นับวันที่สมมติด้วย', () => {
    const s = summarizeCycle(daily, [{ id: 'f', name: 'ค่าอาหาร', amount: 20, perDay: true, sortOrder: 0 }], [], dec, '2026-12-15')
    expect(s.items[0]).toMatchObject({ amount: 200, days: 10 })
  })

  it('ไม่นับวันที่ยังไม่ถึง และรอบที่ผ่านไปแล้วนับถึงวันสิ้นรอบ', () => {
    expect(unrecordedWeekdays(dec, [], '2026-11-30')).toBe(0)
    expect(unrecordedWeekdays(cycleFor('2026-11-10', null), [], '2026-12-14')).toBe(21) // พ.ย. 2569 มี 21 วันทำการ
  })

  it('ทำงานจันทร์–เสาร์: นับวันเสาร์ที่ยังไม่บันทึกด้วย', () => {
    // 1–14 ธ.ค. จ.–ศ. 10 วัน + เสาร์ 5, 12 = 12 วัน
    expect(unrecordedWeekdays(dec, [], '2026-12-15', 'mon-sat')).toBe(12)
    const s = summarizeCycle({ ...daily, workWeek: 'mon-sat' }, [], [entry('2026-12-05', { hours15: 2 })], dec, '2026-12-15')
    expect(s).toMatchObject({ assumedDays: 11, paidDays: 12, salary: 9600 })
  })

  it('รายเดือนไม่เปลี่ยน', () => {
    const s = summarizeCycle({ salary: 18000, cutoffDay: null, payday: null }, [], [], dec, '2026-12-15')
    expect(s).toMatchObject({ assumedDays: 0, paidDays: 0, salary: 18000, workedDays: 0 })
  })
})

describe('วันลา', () => {
  const dec = cycleFor('2026-12-14', null)
  const leave = (d: string, leavePaid?: boolean) => entry(d, { status: 'leave', ...(leavePaid === undefined ? {} : { leavePaid }) })
  const daily = { payType: 'daily' as const, salary: 400, cutoffDay: null, payday: null }
  const monthly = { salary: 18000, cutoffDay: null, payday: null }

  it('รายวัน: ลาได้เงิน = ค่าแรง 1 วัน ลาไม่ได้เงิน = 0', () => {
    const s = summarizeCycle(daily, [], [leave('2026-12-01', true), leave('2026-12-02', false)], dec)
    expect(s.leave).toEqual({ paidDays: 1, unpaidDays: 1, amount: 400 })
    expect(s.total).toBe(400)
    expect(s.workedDays).toBe(0) // ไม่ได้รายได้ต่อวัน เช่น ค่ากะ
  })
  it('รายเดือน: ลาได้เงินยอดเท่าเดิม ลาไม่ได้เงินหักเงินเดือน ÷ 30', () => {
    expect(summarizeCycle(monthly, [], [leave('2026-12-01', true)], dec).total).toBe(18000)
    expect(summarizeCycle(monthly, [], [leave('2026-12-01', false)], dec).total).toBe(17400)
  })
  it('หักได้ไม่เกินเงินเดือน', () => {
    const all = Array.from({ length: 31 }, (_, i) => leave(`2026-12-${String(i + 1).padStart(2, '0')}`, false))
    expect(summarizeCycle(monthly, [], all, dec).total).toBe(0)
  })
  it('วันลาเก่าที่ไม่ได้แยกประเภท ยอดไม่เปลี่ยน', () => {
    expect(summarizeCycle(monthly, [], [leave('2026-12-01')], dec).total).toBe(18000)
    expect(summarizeCycle(daily, [], [leave('2026-12-01')], dec).total).toBe(0)
  })
})

describe('รายวัน: ทำงานวันหยุดได้ 2 เท่าแทนค่าแรง ไม่ซ้อนกัน', () => {
  const daily = { payType: 'daily' as const, salary: 800, cutoffDay: null, payday: null }
  const dec = cycleFor('2026-12-14', null)

  it('นักขัตฤกษ์วันธรรมดา (สถานะวันทำงาน) ทำ 8 ชม. สองแรง = 1,600 ไม่ใช่ 2,400', () => {
    const s = summarizeCycle(daily, [], [entry('2026-12-10', { hours2: 8 })], dec)
    expect(s.paidDays).toBe(0)
    expect(s.salary + s.ot.total).toBe(1600)
  })

  it('ตั้งเป็นวันหยุดก็ได้เท่ากัน', () => {
    const s = summarizeCycle(daily, [], [entry('2026-12-10', { status: 'off', hours2: 8 })], dec)
    expect(s.salary + s.ot.total).toBe(1600)
  })

  it('สองแรงแล้วต่อ OT 3 เท่า 2 ชม. = 1,600 + 600', () => {
    const s = summarizeCycle(daily, [], [entry('2026-12-10', { hours2: 8, hours3: 2 })], dec)
    expect(s.salary + s.ot.total).toBe(2200)
  })

  it('วันทำงานปกติยังได้ค่าแรง + OT 1.5', () => {
    const s = summarizeCycle(daily, [], [entry('2026-12-09', { hours15: 2 })], dec)
    expect(s.salary + s.ot.total).toBe(800 + 300)
  })

  it('วันทำงานวันหยุดยังนับเป็นวันมาทำงานสำหรับค่าอาหาร', () => {
    const s = summarizeCycle(daily, [{ id: 'f', name: 'ค่าอาหาร', amount: 20, perDay: true, sortOrder: 0 }], [entry('2026-12-10', { hours2: 8 })], dec)
    expect(s.items[0]).toMatchObject({ days: 1, amount: 20 })
  })

  it('getsDailyWage', () => {
    expect(getsDailyWage({ status: 'work' })).toBe(true)
    expect(getsDailyWage({ status: 'work', hours2: 8 })).toBe(false)
    expect(getsDailyWage({ status: 'off' })).toBe(false)
    expect(getsDailyWage({ status: 'leave' })).toBe(false)
  })
})

describe('สถานะเริ่มต้นของวัน', () => {
  it('จันทร์–ศุกร์: เสาร์อาทิตย์เป็นวันหยุด', () => {
    expect(defaultStatusFor('2026-12-12')).toBe('off') // เสาร์
    expect(defaultStatusFor('2026-12-14')).toBe('work') // จันทร์
  })
  it('จันทร์–เสาร์: เสาร์เป็นวันทำงาน อาทิตย์ยังเป็นวันหยุด', () => {
    expect(defaultStatusFor('2026-12-12', 'mon-sat')).toBe('work')
    expect(defaultStatusFor('2026-12-13', 'mon-sat')).toBe('off')
  })
})

describe('รูปแบบวันที่ไทย', () => {
  it('2026-12-18 → ศุกร์ 18 ธ.ค. 2569', () => {
    expect(formatThaiDate('2026-12-18')).toBe('ศุกร์ 18 ธ.ค. 2569')
  })
})
