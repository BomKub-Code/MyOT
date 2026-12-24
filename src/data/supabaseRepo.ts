import type { Db } from '../lib/supabase'
import {
  entryFromRow, entryToRow, itemFromRow, itemToRow, memberFromRow, profileFromRow, profileToRow, rankingFromRows,
  type IncomeItemRow, type MemberRow, type OtEntryRow, type ProfileRow, type RankingRow,
} from './mappers'
import { isOffline, looksLikeNetworkFailure, NetworkError } from './errors'
import type { Repo } from './repo'

/** เก็บข้อมูลใน Supabase (Row Level Security ใน schema.sql ทำให้เข้าถึงได้เฉพาะข้อมูลของตัวเอง) */
export function createSupabaseRepo(db: Pick<Db, 'from' | 'rpc'>, userId: string): Repo {
  const fail = (action: string, error: { message: string }) => {
    if (isOffline() || looksLikeNetworkFailure(error.message)) throw new NetworkError(`${action}: ไม่มีการเชื่อมต่อ`)
    throw new Error(`${action}: ${error.message}`)
  }

  return {
    async getProfile() {
      const { data, error } = await db.from('profiles').select('user_id, created_at, display_name, birth_year, birth_date, gender, avatar, pay_type, work_week, salary, salary_changes, deductions, cutoff_day, cutoff_overrides, payday, payday_overrides, actual_pay').eq('user_id', userId).maybeSingle()
      if (error) fail('โหลดโปรไฟล์', error)
      return data ? profileFromRow(data as ProfileRow) : null
    },

    async saveProfile(p) {
      const { error } = await db.from('profiles').upsert(profileToRow(userId, p), { onConflict: 'user_id' })
      if (error) fail('บันทึกโปรไฟล์', error)
    },

    async listIncomeItems() {
      const { data, error } = await db
        .from('income_items')
        .select('id, user_id, name, amount, per_day, sort_order')
        .eq('user_id', userId)
        .order('sort_order')
      if (error) fail('โหลดรายการรายได้', error)
      return ((data ?? []) as IncomeItemRow[]).map(itemFromRow)
    },

    async replaceIncomeItems(items) {
      // เพิ่ม/แก้รายการที่มี แล้วลบรายการที่ผู้ใช้เอาออก
      if (items.length > 0) {
        const { error } = await db.from('income_items').upsert(items.map((it) => itemToRow(userId, it)), { onConflict: 'id' })
        if (error) fail('บันทึกรายการรายได้', error)
      }
      let del = db.from('income_items').delete().eq('user_id', userId)
      if (items.length > 0) del = del.notIn('id', items.map((it) => it.id))
      const { error } = await del
      if (error) fail('ลบรายการรายได้', error)
    },

    async listEntries(start, end) {
      const { data, error } = await db
        .from('ot_entries')
        .select('user_id, work_date, status, leave_paid, hours_15, hours_1, hours_2, hours_3, note')
        .eq('user_id', userId)
        .gte('work_date', start)
        .lte('work_date', end)
        .order('work_date')
      if (error) fail('โหลดบันทึก', error)
      return ((data ?? []) as OtEntryRow[]).map(entryFromRow)
    },

    async getEntry(date) {
      const { data, error } = await db
        .from('ot_entries')
        .select('user_id, work_date, status, leave_paid, hours_15, hours_1, hours_2, hours_3, note')
        .eq('user_id', userId)
        .eq('work_date', date)
        .maybeSingle()
      if (error) fail('โหลดบันทึก', error)
      return data ? entryFromRow(data as OtEntryRow) : null
    },

    async saveEntry(e) {
      const { error } = await db.from('ot_entries').upsert(entryToRow(userId, e), { onConflict: 'user_id,work_date' })
      if (error) fail('บันทึก', error)
    },

    async writeEntries(save, remove = []) {
      if (save.length > 0) {
        const { error } = await db.from('ot_entries').upsert(save.map((e) => entryToRow(userId, e)), { onConflict: 'user_id,work_date' })
        if (error) fail('บันทึกหลายวัน', error)
      }
      if (remove.length > 0) {
        const { error } = await db.from('ot_entries').delete().eq('user_id', userId).in('work_date', remove)
        if (error) fail('ลบบันทึกหลายวัน', error)
      }
    },

    async getAvatarImage() {
      const { data, error } = await db.from('avatar_images').select('image').eq('user_id', userId).maybeSingle()
      if (error) fail('โหลดรูปโปรไฟล์', error)
      return (data as { image: string } | null)?.image ?? null
    },

    async saveAvatarImage(image) {
      const { error } = image
        ? await db.from('avatar_images').upsert({ user_id: userId, image, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
        : await db.from('avatar_images').delete().eq('user_id', userId)
      if (error) fail('บันทึกรูปโปรไฟล์', error)
    },

    async recordVisits(dates) {
      const rows = dates.map((visit_date) => ({ user_id: userId, visit_date }))
      const { error } = await db.from('app_visits').upsert(rows, { onConflict: 'user_id,visit_date', ignoreDuplicates: true })
      if (error) fail('บันทึกการเข้าแอป', error)
    },

    async listCheckins() {
      // ใหม่ก่อน: ถ้าเกินจำนวนแถวที่ระบบคืน วันนี้ยังอยู่ในผลเสมอ
      const { data, error } = await db.from('daily_checkins').select('check_date').eq('user_id', userId).order('check_date', { ascending: false })
      if (error) fail('โหลดเช็กอิน', error)
      return ((data ?? []) as { check_date: string }[]).map((r) => r.check_date)
    },

    async checkIn(date) {
      const { error } = await db.from('daily_checkins').upsert({ user_id: userId, check_date: date }, { onConflict: 'user_id,check_date', ignoreDuplicates: true })
      // ฐานข้อมูลรับเฉพาะวันนี้/เมื่อวาน · ส่งช้ากว่านั้นหรือนาฬิกาเครื่องผิด = ไม่ได้แต้ม ไม่ต้องลองซ้ำ
      if (error && (error as { code?: string }).code !== '42501') fail('เช็กอิน', error)
    },

    async getMembership() {
      const { data, error } = await db.from('leaderboard_members').select('display_name, joined_on').eq('user_id', userId).maybeSingle()
      if (error) fail('โหลดสถานะอันดับ', error)
      return data ? memberFromRow(data as MemberRow) : null
    },

    async joinLeaderboard(displayName) {
      const { data, error } = await db
        .from('leaderboard_members')
        .upsert({ user_id: userId, display_name: displayName }, { onConflict: 'user_id' })
        .select('display_name, joined_on')
        .single()
      if (error) fail('เข้าร่วมอันดับ', error)
      return memberFromRow(data as MemberRow)
    },

    async leaveLeaderboard() {
      const { error } = await db.from('leaderboard_members').delete().eq('user_id', userId)
      if (error) fail('ออกจากอันดับ', error)
    },

    async getRanking({ year, month }) {
      const { data, error } = await db.rpc('get_leaderboard', { p_year: year, p_month: month })
      if (error) fail('โหลดอันดับ', error)
      return rankingFromRows((data ?? []) as RankingRow[])
    },

    // ลบผู้ใช้ใน auth.users → ตารางทั้งหมดลบตาม (on delete cascade) · แบบสอบถามเก็บแยก ไม่มี user_id
    async deleteAccount({ reasons, note }) {
      const { error } = await db.rpc('delete_my_account', { reasons, note })
      if (error) fail('ลบบัญชี', error)
    },

    async deleteEntry(date) {
      const { error } = await db.from('ot_entries').delete().eq('user_id', userId).eq('work_date', date)
      if (error) fail('ลบบันทึก', error)
    },
  }
}
