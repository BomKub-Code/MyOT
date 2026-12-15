import { centerSquare } from '../domain/avatar'

export const AVATAR_PX = 256 // คมพอสำหรับวงกลม 132px บนจอความละเอียด 2 เท่า
const TARGET = 50 * 1024 // ไบต์ · ถ้ายังเกินจะลดคุณภาพลง
const MAX_INPUT = 25 * 1024 * 1024

export class ImageError extends Error {}

/**
 * ย่อรูปในเครื่องก่อนส่ง: ตัดกลางเป็นจัตุรัส 256×256 แล้วบันทึกเป็น JPEG
 * วาดใหม่ทั้งรูป ข้อมูลที่ฝังมา (ตำแหน่งที่ถ่าย รุ่นมือถือ) จึงไม่ติดไปด้วย
 */
export async function squeezeImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/') && !/\.(heic|heif)$/i.test(file.name)) throw new ImageError('ไฟล์นี้ไม่ใช่รูปภาพ')
  if (file.size > MAX_INPUT) throw new ImageError('รูปใหญ่เกิน 25 MB เลือกรูปอื่น')

  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => {
      throw new ImageError('เปิดรูปนี้ไม่ได้ ลองใช้รูป JPG หรือ PNG')
    })
    const { x, y, size } = centerSquare(img.naturalWidth, img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = AVATAR_PX
    const ctx = canvas.getContext('2d')
    if (!ctx || size === 0) throw new ImageError('เปิดรูปนี้ไม่ได้ ลองใช้รูป JPG หรือ PNG')
    ctx.fillStyle = '#FFFFFF' // รูปพื้นใส
    ctx.fillRect(0, 0, AVATAR_PX, AVATAR_PX)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, x, y, size, size, 0, 0, AVATAR_PX, AVATAR_PX)

    let out = ''
    for (const quality of [0.82, 0.7, 0.55, 0.4]) {
      out = canvas.toDataURL('image/jpeg', quality)
      if (dataUrlBytes(out) <= TARGET) break
    }
    return out
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const dataUrlBytes = (dataUrl: string): number => Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4)
