/**
 * ที่จำข้อมูลแบบ "แสดงของที่มีทันที แล้วอัปเดตเบื้องหลัง" (stale-while-revalidate)
 * - get: อ่านข้อมูลที่จำไว้ (undefined = ยังไม่เคยโหลด)
 * - fetch: ขอข้อมูลใหม่ (ถ้ากำลังขอ key เดียวกันอยู่ จะรอคำขอเดิม ไม่ยิงซ้ำ)
 * - set: ใส่ข้อมูลเองทันที เช่น หลังกดบันทึก
 * - revalidate: ขอใหม่ทุก key ที่ขึ้นต้นด้วย prefix โดยยังแสดงของเดิมระหว่างรอ
 * - จำลง storage ด้วย เปิดแอปครั้งถัดไปก็มีข้อมูลขึ้นทันที
 */
export type QueryCache = ReturnType<typeof createQueryCache>

const STORAGE_KEY = 'myot:query-cache:v1'
const MAX_PERSISTED = 60

export function createQueryCache(storage: Storage | null = typeof localStorage === 'undefined' ? null : localStorage) {
  const data = new Map<string, unknown>()
  const fetchers = new Map<string, () => Promise<unknown>>()
  const inflight = new Map<string, Promise<unknown>>()
  const listeners = new Set<() => void>()
  let version = 0

  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (raw) for (const [k, v] of JSON.parse(raw) as [string, unknown][]) data.set(k, v)
  } catch {
    storage?.removeItem(STORAGE_KEY)
  }

  let persistTimer: ReturnType<typeof setTimeout> | undefined
  const persist = () => {
    if (!storage) return
    clearTimeout(persistTimer)
    persistTimer = setTimeout(() => {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify([...data.entries()].slice(-MAX_PERSISTED)))
      } catch {
        // storage เต็มหรือถูกปิด ก็ใช้แค่ในหน่วยความจำ
      }
    }, 300)
  }
  const notify = () => {
    version++
    persist()
    listeners.forEach((l) => l())
  }

  const cache = {
    get<T>(key: string): T | undefined {
      return data.get(key) as T | undefined
    },
    has(key: string) {
      return data.has(key)
    },
    set<T>(key: string, value: T) {
      data.delete(key) // ย้ายไปท้ายสุด (ใหม่สุด) เวลาจำลง storage
      data.set(key, value)
      notify()
    },
    fetch<T>(key: string, fn: () => Promise<T>): Promise<T> {
      fetchers.set(key, fn)
      const running = inflight.get(key)
      if (running) return running as Promise<T>
      const p = fn()
        .then((value) => {
          cache.set(key, value)
          return value
        })
        .finally(() => inflight.delete(key))
      inflight.set(key, p)
      return p
    },
    /** ขอข้อมูลใหม่ของทุก key ที่ขึ้นต้นด้วย prefix (ของเดิมยังแสดงอยู่ระหว่างรอ) */
    revalidate(prefix: string) {
      for (const [key, fn] of fetchers) if (key.startsWith(prefix)) void cache.fetch(key, fn).catch(() => {})
    },
    /** ลืมทุก key ที่ขึ้นต้นด้วย prefix (เช่น ข้อมูลคนอื่นที่ไม่มีสิทธิ์ดูแล้ว) */
    forget(prefix: string) {
      for (const key of [...data.keys()]) if (key.startsWith(prefix)) data.delete(key)
      for (const key of [...fetchers.keys()]) if (key.startsWith(prefix)) fetchers.delete(key)
      notify()
    },
    /** ลบทุกอย่าง (เช่น ตอนออกจากระบบ) */
    clear() {
      data.clear()
      fetchers.clear()
      storage?.removeItem(STORAGE_KEY)
      notify()
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    version: () => version,
  }
  return cache
}

export const queryCache = createQueryCache()
