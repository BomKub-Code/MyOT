import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useAuth } from '../auth/useAuth'
import type { Avatar } from '../domain/avatar'
import { addDays, todayISO, lastDayOfMonth, makeISO, parts, type ISODate } from '../domain/dates'
import { cycleFor, firstRecordDate, unpaidCycle } from '../domain/pay'
import { hasWage } from '../domain/salary'
import type { Membership, Ranking, RankPeriod } from '../domain/leaderboard'
import type { IncomeItem, OtEntry, Profile } from '../domain/types'
import { queryCache } from './queryCache'
import type { Repo } from './repo'
import { useRepo } from './useRepo'

/**
 * อ่านข้อมูลผ่านที่จำไว้: มีของเดิม → แสดงทันที แล้วขอใหม่เบื้องหลัง
 * data === undefined แปลว่ายังไม่เคยโหลดเลย (ให้แสดงโครงหน้า/skeleton)
 */
export function useQuery<T>(key: string | null, fn: () => Promise<T>): { data: T | undefined; error: boolean } {
  const data = useSyncExternalStore(
    queryCache.subscribe,
    () => (key ? queryCache.get<T>(key) : undefined),
    () => undefined,
  )
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  })
  useEffect(() => {
    if (!key) return
    queryCache.fetch(key, () => fnRef.current()).catch(() => setErrorKey(key))
  }, [key])
  return { data, error: key !== null && errorKey === key && data === undefined }
}

const keys = {
  profile: (uid: string) => `${uid}|profile`,
  avatar: (uid: string) => `${uid}|avatar`,
  member: (uid: string) => `${uid}|member`,
  rank: (uid: string, p: RankPeriod) => `${uid}|rank|${p.year}-${p.month ?? 'all'}`,
  items: (uid: string) => `${uid}|items`,
  checkins: (uid: string) => `${uid}|checkins`,
  entry: (uid: string, date: ISODate) => `${uid}|entry|${date}`,
  entries: (uid: string, start: ISODate, end: ISODate) => `${uid}|entries|${start}|${end}`,
}

function useUid() {
  return useAuth().user?.id ?? 'anonymous'
}

export function useProfileQuery() {
  const repo = useRepo()
  return useQuery<Profile | null>(keys.profile(useUid()), () => repo.getProfile())
}
/** รูปที่อัปโหลด โหลดเฉพาะตอนที่ผู้ใช้เลือกใช้รูปแบบนี้ */
export function useAvatarImageQuery(enabled: boolean) {
  const repo = useRepo()
  const uid = useUid()
  return useQuery<string | null>(enabled ? keys.avatar(uid) : null, () => repo.getAvatarImage())
}
/** null = ยังไม่เข้าร่วมอันดับ */
export function useMembershipQuery() {
  const repo = useRepo()
  return useQuery<Membership | null>(keys.member(useUid()), () => repo.getMembership())
}
export function useRankingQuery(period: RankPeriod) {
  const repo = useRepo()
  return useQuery<Ranking>(keys.rank(useUid(), period), () => repo.getRanking(period))
}
export function useIncomeItemsQuery() {
  const repo = useRepo()
  return useQuery<IncomeItem[]>(keys.items(useUid()), () => repo.listIncomeItems())
}
export function useEntryQuery(date: ISODate) {
  const repo = useRepo()
  return useQuery<OtEntry | null>(keys.entry(useUid(), date), () => repo.getEntry(date))
}
export function useCheckinsQuery() {
  const repo = useRepo()
  return useQuery<ISODate[]>(keys.checkins(useUid()), () => repo.listCheckins())
}
/** บันทึกของวันนี้ = เช็กอิน · ส่งไม่สำเร็จไม่ทำให้การบันทึกล้ม */
async function checkInIfToday(repo: Repo, uid: string, dates: ISODate[]) {
  const today = todayISO()
  if (!dates.includes(today)) return
  try {
    await repo.checkIn(today)
  } catch {
    return
  }
  const now = queryCache.get<ISODate[]>(keys.checkins(uid))
  if (now && !now.includes(today)) queryCache.set(keys.checkins(uid), [...now, today])
  queryCache.revalidate(`${uid}|rank|`)
}
/** range = null ระหว่างยังไม่รู้ช่วงวันที่ (เช่น ต้องรอวันตัดรอบจากโปรไฟล์) */
export function useEntriesQuery(range: { start: ISODate; end: ISODate } | null) {
  const repo = useRepo()
  const uid = useUid()
  return useQuery<OtEntry[]>(range ? keys.entries(uid, range.start, range.end) : null, () =>
    repo.listEntries(range!.start, range!.end),
  )
}

/** จำว่าวันนี้เข้าแอป วันละครั้ง ทั้งตอนเปิดแอปและตอนสลับกลับมาในวันใหม่ */
export function useRecordVisit() {
  const repo = useRepo()
  useEffect(() => {
    let sent: ISODate | null = null
    const record = () => {
      const today = todayISO()
      if (document.visibilityState !== 'visible' || sent === today) return
      sent = today
      repo.recordVisits([today]).catch(() => {
        sent = null // ไม่สำเร็จ ลองใหม่ครั้งหน้าที่กลับมาเปิด
      })
    }
    record()
    document.addEventListener('visibilitychange', record)
    return () => document.removeEventListener('visibilitychange', record)
  }, [repo])
}

/**
 * ขอบเขตข้อมูลย้อนหลัง
 * - recordFrom: วันแรกที่ลงข้อมูลใหม่ได้ (รอบที่เริ่มใช้แอป)
 * - viewFrom: วันแรกที่ย้อนดูได้ ปกติเท่ากัน แต่ถ้ามีบันทึกเก่ากว่านั้นอยู่แล้วยังเปิดดูได้ (ไม่ซ่อนข้อมูลผู้ใช้)
 * null = ไม่จำกัด
 */
export function useHistoryLimit(profile: Profile | null | undefined): { recordFrom: ISODate | null; viewFrom: ISODate | null } {
  const recordFrom = profile ? firstRecordDate(profile) : null
  const before = recordFrom ? addDays(recordFrom, -1) : null
  const range = useMemo(() => (before ? { start: '2000-01-01', end: before } : null), [before])
  const older = useEntriesQuery(range).data
  return { recordFrom, viewFrom: older?.[0]?.workDate ?? recordFrom }
}

/** บันทึก/ลบ แล้วอัปเดตที่จำไว้ทันที (หน้าอื่นที่ใช้ข้อมูลเดียวกันจะขอใหม่เบื้องหลัง) */
export function useDataActions() {
  const repo = useRepo()
  const uid = useUid()
  return {
    saveEntry: useCallback(
      async (e: OtEntry) => {
        await repo.saveEntry(e)
        await checkInIfToday(repo, uid, [e.workDate])
        queryCache.set(keys.entry(uid, e.workDate), e)
        queryCache.revalidate(`${uid}|entries|`)
        queryCache.revalidate(`${uid}|rank|`)
      },
      [repo, uid],
    ),
    deleteEntry: useCallback(
      async (date: ISODate) => {
        await repo.deleteEntry(date)
        queryCache.set(keys.entry(uid, date), null)
        queryCache.revalidate(`${uid}|entries|`)
        queryCache.revalidate(`${uid}|rank|`)
      },
      [repo, uid],
    ),
    /**
     * ลงหลายวันแบบเดียวกันพร้อมกัน (หมายเหตุเดิมของแต่ละวันไม่หาย) · คืนฟังก์ชันยกเลิกทั้งชุด
     * อ่านของเดิมจากระบบก่อนทับ เพื่อให้ยกเลิกแล้วได้ค่าเดิมจริง ไม่ใช่ค่าที่จำไว้ในเครื่อง
     */
    saveMany: useCallback(
      async (dates: ISODate[], make: (date: ISODate, note: string) => OtEntry): Promise<() => Promise<void>> => {
        const sorted = [...dates].sort()
        const wanted = new Set(sorted)
        const old = (await repo.listEntries(sorted[0], sorted.at(-1)!)).filter((e) => wanted.has(e.workDate))
        const before = new Map(old.map((e) => [e.workDate, e]))
        const write = async (save: OtEntry[], remove: ISODate[]) => {
          await repo.writeEntries(save, remove)
          for (const e of save) queryCache.set(keys.entry(uid, e.workDate), e)
          for (const d of remove) queryCache.set(keys.entry(uid, d), null)
          queryCache.revalidate(`${uid}|entries|`)
          queryCache.revalidate(`${uid}|rank|`)
        }
        await write(sorted.map((d) => make(d, before.get(d)?.note ?? '')), [])
        await checkInIfToday(repo, uid, sorted)
        return () => write(old, sorted.filter((d) => !before.has(d)))
      },
      [repo, uid],
    ),
    saveProfile: useCallback(
      async (profile: Profile) => {
        await repo.saveProfile(profile)
        queryCache.set(keys.profile(uid), profile)
      },
      [repo, uid],
    ),
    /** แก้จากโปรไฟล์ล่าสุดในเครื่อง ไม่ทับช่องอื่นที่เพิ่งแก้ */
    updateProfile: useCallback(
      async (change: (p: Profile) => Profile) => {
        const now = queryCache.get<Profile | null>(keys.profile(uid))
        if (!now) return
        const next = change(now)
        await repo.saveProfile(next)
        queryCache.set(keys.profile(uid), next)
      },
      [repo, uid],
    ),
    /** image = รูปที่ใช้คู่กับแบบ "photo" · แบบอื่นส่ง null เพื่อลบรูปเก่าออกจากระบบ ไม่เก็บไว้โดยไม่ได้ใช้ */
    saveAvatar: useCallback(
      async (profile: Profile, avatar: Avatar, image: string | null) => {
        const had = profile.avatar?.kind === 'photo'
        if (image) await repo.saveAvatarImage(image)
        const next = { ...profile, avatar }
        await repo.saveProfile(next)
        if (!image && had) await repo.saveAvatarImage(null)
        queryCache.set(keys.avatar(uid), image)
        queryCache.set(keys.profile(uid), next)
      },
      [repo, uid],
    ),
    joinLeaderboard: useCallback(
      async (displayName: string) => {
        const member = await repo.joinLeaderboard(displayName)
        queryCache.set(keys.member(uid), member)
        queryCache.revalidate(`${uid}|rank|`)
      },
      [repo, uid],
    ),
    leaveLeaderboard: useCallback(async () => {
      await repo.leaveLeaderboard()
      queryCache.set(keys.member(uid), null)
      queryCache.forget(`${uid}|rank|`) // ชื่อของคนอื่นไม่ค้างในเครื่อง
    }, [repo, uid]),
    saveIncome: useCallback(
      async (profile: Profile, items: IncomeItem[]) => {
        await repo.saveProfile(profile)
        await repo.replaceIncomeItems(items)
        queryCache.set(keys.profile(uid), profile)
        queryCache.set(keys.items(uid), items)
      },
      [repo, uid],
    ),
  }
}

/** หลังเปิดแอปเสร็จ: โหลดข้อมูลของวันนี้ เดือนนี้ และรอบนี้ไว้ก่อน → กดแท็บไหนก็มีข้อมูลรออยู่ */
export async function prefetchData(repo: Repo, uid: string, today = todayISO()) {
  const quiet = <T,>(p: Promise<T>) => p.catch(() => undefined)
  const { year, month } = parts(today)
  const monthStart = makeISO(year, month, 1)
  const monthEnd = makeISO(year, month, lastDayOfMonth(year, month))
  const [profile] = await Promise.all([
    quiet(queryCache.fetch(keys.profile(uid), () => repo.getProfile())),
    quiet(queryCache.fetch(keys.items(uid), () => repo.listIncomeItems())),
    quiet(queryCache.fetch(keys.entry(uid, today), () => repo.getEntry(today))),
    quiet(queryCache.fetch(keys.entries(uid, monthStart, monthEnd), () => repo.listEntries(monthStart, monthEnd))),
  ])
  if (profile) {
    const c = cycleFor(today, profile.cutoffDay, profile.cutoffOverrides)
    const unpaid = hasWage(profile) ? unpaidCycle(profile, today) : null // หน้าหลักโชว์รอบนี้ก่อนจนเงินออก
    await Promise.all([c, ...(unpaid ? [unpaid] : [])].map(({ start, end }) => quiet(queryCache.fetch(keys.entries(uid, start, end), () => repo.listEntries(start, end)))))
  }
}

export function usePrefetchData() {
  const repo = useRepo()
  const uid = useUid()
  useEffect(() => {
    const run = () => void prefetchData(repo, uid)
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(run, { timeout: 2000 })
      return () => window.cancelIdleCallback(id)
    }
    const t = setTimeout(run, 800)
    return () => clearTimeout(t)
  }, [repo, uid])
}
