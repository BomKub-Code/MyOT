import type { Repo } from './repo'

/**
 * ใช้ตอนพัฒนาเท่านั้น: จำลองเน็ตช้า เพื่อดูหน้าจอระหว่างรอข้อมูล
 * เปิดด้วย localStorage.setItem('myot:debug-latency', '800') แล้วรีโหลด (ปิด: removeItem)
 * ในเว็บจริง (production build) โค้ดส่วนนี้ไม่ทำงาน
 */
export function withDebugLatency(repo: Repo): Repo {
  if (!import.meta.env.DEV) return repo
  const ms = Number(localStorage.getItem('myot:debug-latency') ?? 0)
  if (!ms) return repo
  const wait = () => new Promise((r) => setTimeout(r, ms))
  // หน่วงเฉพาะคำสั่งอ่าน/เขียนข้อมูล (flush / pendingCount ของ offlineRepo คงเดิม)
  const slow = new Set(['getProfile', 'saveProfile', 'listIncomeItems', 'replaceIncomeItems', 'listEntries', 'getEntry', 'saveEntry', 'deleteEntry', 'writeEntries', 'getAvatarImage', 'saveAvatarImage', 'recordVisits', 'listCheckins', 'checkIn', 'getMembership', 'joinLeaderboard', 'leaveLeaderboard', 'getRanking', 'deleteAccount'])
  const out: Record<string, unknown> = { ...repo }
  for (const [name, fn] of Object.entries(repo)) {
    if (slow.has(name) && typeof fn === 'function') {
      out[name] = async (...args: unknown[]) => (await wait(), (fn as (...a: unknown[]) => unknown)(...args))
    }
  }
  return out as unknown as Repo
}
