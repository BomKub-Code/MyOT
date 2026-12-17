import { describe, expect, it } from 'vitest'
import { entryFromRow, entryToRow, itemFromRow, itemToRow, profileFromRow, profileToRow } from './mappers'
import type { Profile } from '../domain/types'

describe('mappers', () => {
  it('วันเงินออกที่เลื่อน: ไป-กลับเท่าเดิม และไม่มีช่อง = ไม่ส่งไปทับของในระบบ', () => {
    const p: Profile = { salary: 18000, cutoffDay: null, payday: 5, paydayOverrides: { '2026-12': '2026-12-29' } }
    expect(profileFromRow(profileToRow('u1', p))).toMatchObject({ paydayOverrides: { '2026-12': '2026-12-29' } })
    const row = profileToRow('u1', { salary: 18000, cutoffDay: null, payday: 5 })
    expect(row).not.toHaveProperty('payday_overrides')
  })
  it('profile: แถว ↔ แอป (numeric ที่มาเป็นสตริงถูกแปลงเป็นตัวเลข)', () => {
    expect(profileFromRow({ user_id: 'u', salary: '18000.00', cutoff_day: 20, payday: null })).toEqual({
      displayName: null, birthYear: null, payType: 'monthly', workWeek: 'mon-fri', salary: 18000, salaryChanges: [], cutoffDay: 20, cutoffOverrides: {}, payday: null,
    })
    expect(profileToRow('u', { salary: 18000, cutoffDay: null, payday: 25 })).toMatchObject({
      user_id: 'u', pay_type: 'monthly', salary: 18000, cutoff_day: null, payday: 25,
    })
  })

  it('profile: รูปโปรไฟล์ไปแล้วกลับได้ค่าเดิม ไม่เคยเลือก = ไม่มีช่อง', () => {
    const p: Profile = { salary: 18000, cutoffDay: null, payday: null, avatar: { kind: 'letter', color: 'pink' } }
    expect(profileFromRow(profileToRow('u1', p)).avatar).toEqual(p.avatar)
    expect(profileToRow('u1', { ...p, avatar: undefined }).avatar).toBeNull()
    expect(profileFromRow(profileToRow('u1', { ...p, avatar: undefined }))).not.toHaveProperty('avatar')
  })
  it('profile: เพศไปแล้วกลับได้ค่าเดิม ไม่ระบุหรือค่าที่ไม่รู้จัก = ไม่มีช่อง', () => {
    const p: Profile = { salary: 18000, cutoffDay: null, payday: null, gender: 'other' }
    expect(profileFromRow(profileToRow('u1', p)).gender).toBe('other')
    expect(profileToRow('u1', { ...p, gender: null }).gender).toBeNull()
    expect(profileFromRow({ ...profileToRow('u1', p), gender: 'x' })).not.toHaveProperty('gender')
  })
  it('profile: ค่าแรงรายวันไปแล้วกลับได้ค่าเดิม', () => {
    const p = { displayName: 'สมชาย', birthYear: 1998, payType: 'daily' as const, workWeek: 'mon-sat' as const, salary: 400, salaryChanges: [], cutoffDay: null, cutoffOverrides: { '2026-12': '2026-12-29' }, payday: null }
    const row = profileToRow('u', p)
    expect(row.pay_type).toBe('daily')
    expect(row.work_week).toBe('mon-sat')
    expect(profileFromRow(row)).toEqual(p)
  })

  it('profile: ประวัติเงินเดือน (jsonb) ไปแล้วกลับได้ค่าเดิม', () => {
    const p = { displayName: null, birthYear: null, payType: 'monthly' as const, workWeek: 'mon-fri' as const, salary: 18000, salaryChanges: [{ from: '2026-12-21', salary: 19000 }], cutoffDay: 20, cutoffOverrides: {}, payday: 5 }
    const row = profileToRow('u', p)
    expect(row.salary_changes).toEqual(p.salaryChanges)
    expect(profileFromRow({ ...row, salary_changes: [{ from: '2026-12-21', salary: '19000' }] })).toEqual(p)
  })

  it('profile: รายการหักไปแล้วกลับได้ค่าเดิม · ไม่เคยตั้ง = ไม่ส่ง จึงไม่ทับของเดิมในระบบ', () => {
    const p: Profile = { salary: 18000, cutoffDay: null, payday: null, deductions: [{ from: '2026-12-01', sso: 'auto', fund: null, others: [{ name: 'กยศ.', amount: 700 }] }] }
    expect(profileFromRow(profileToRow('u', p)).deductions).toEqual(p.deductions)
    expect(profileToRow('u', { ...p, deductions: undefined })).not.toHaveProperty('deductions')
    expect(profileToRow('u', { ...p, deductions: [] })).toHaveProperty('deductions', []) // ปิดทั้งหมดต้องส่งไปล้าง
  })

  it('income item: ไปแล้วกลับได้ค่าเดิม', () => {
    const item = { id: 'i1', name: 'ค่าอาหาร', amount: 20, perDay: true, sortOrder: 1 }
    expect(itemFromRow(itemToRow('u', item))).toEqual(item)
  })

  it('ot entry: ประเภทการลาไปแล้วกลับได้ค่าเดิม · วันลาเก่าไม่มีประเภท', () => {
    const leave = { workDate: '2026-12-18', status: 'leave' as const, leavePaid: false, hours15: 0, hours1: 0, hours2: 0, hours3: 0, note: '' }
    expect(entryFromRow(entryToRow('u', leave))).toEqual(leave)
    expect(entryFromRow({ ...entryToRow('u', leave), leave_paid: null })).not.toHaveProperty('leavePaid')
    expect(entryToRow('u', { ...leave, status: 'work' }).leave_paid).toBeNull()
  })

  it('ot entry: หมายเหตุว่างเก็บเป็น null และอ่านกลับเป็นสตริงว่าง', () => {
    const e = { workDate: '2026-12-18', status: 'work' as const, hours15: 2, hours1: 0, hours2: 1.5, hours3: 0, note: '' }
    const row = entryToRow('u', e)
    expect(row.note).toBeNull()
    expect(entryFromRow({ ...row, hours_15: '2.0' })).toEqual(e)
  })
})
