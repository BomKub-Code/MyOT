/** ส่งข้อมูลไม่ได้เพราะไม่มีเน็ต (ต่างจาก error อื่น เช่น สิทธิ์ไม่พอ) */
export class NetworkError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NetworkError'
  }
}

/** ข้อความ error ของ fetch ที่หมายถึงเน็ตหลุด (Chrome / Safari / Firefox) */
export function looksLikeNetworkFailure(message: string): boolean {
  return /failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(message)
}

export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}
