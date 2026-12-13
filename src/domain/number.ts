/** "18,000" / " 18000.5 " → ตัวเลข, ค่าว่างหรือไม่ใช่ตัวเลข → null */
export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[,\s฿]/g, '').replace(/บาท$/, '')
  if (cleaned === '') return null
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  return Number(cleaned)
}

/** 18000 → "18,000" สำหรับใส่กลับในช่องกรอก */
export function formatAmountInput(n: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n)
}
