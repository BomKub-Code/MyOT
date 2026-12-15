import body from '../assets/logo.webp'

export type ShareCard = { who: string; title: string; caption: string; hours: string | null }

const W = 1080
const H = 1350
const FONT = "'Anuphan', sans-serif"

/** วาดการ์ดฉายาเป็นรูป PNG ในเครื่อง (ไม่ส่งขึ้นระบบ) · ไม่มีเงินเดือนหรือยอดเงินในรูป */
export async function drawShareCard(canvas: HTMLCanvasElement, c: ShareCard): Promise<void> {
  // รอฟอนต์ ไม่อย่างนั้นรูปจะออกมาเป็นฟอนต์ของเครื่อง
  const text = c.who + c.title + c.caption + 'OT เดือนนี้ ชม. MyOT จด OT วันละไม่กี่วินาที'
  const [img] = await Promise.all([loadImage(body), ...['400', '600', '700'].map((w) => document.fonts.load(`${w} 40px Anuphan`, text))])
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!
  g.fillStyle = '#1F2A40'
  g.fillRect(0, 0, W, H)

  const r = c.hours ? 220 : 270
  const cy = c.hours ? 320 : 390
  g.save()
  g.beginPath()
  g.arc(W / 2, cy, r, 0, Math.PI * 2)
  g.fillStyle = '#C9D1E0'
  g.fill()
  g.clip()
  g.globalCompositeOperation = 'multiply' // พื้นขาวของรูปกลืนกับวงกลม
  g.drawImage(img, W / 2 - r, cy - r, r * 2, r * 2)
  g.restore()
  g.lineWidth = 20
  g.strokeStyle = '#F2A35E'
  g.beginPath()
  g.arc(W / 2, cy, r + 8, 0, Math.PI * 2)
  g.stroke()

  g.textAlign = 'center'
  let y = cy + r + 105
  const line = (s: string, size: number, weight: number, color: string, gap: number) => {
    g.fillStyle = color
    let px = size
    do g.font = `${weight} ${px}px ${FONT}`
    while (g.measureText(s).width > W - 140 && (px -= 4) > 30)
    g.fillText(s, W / 2, y)
    y += gap
  }
  line(c.who, 46, 400, '#C9D1E0', 115)
  line(c.title, 104, 700, '#FFFFFF', 85)
  line(`“${c.caption}”`, 50, 400, '#C9D1E0', 0)

  if (c.hours) {
    const top = y + 55
    g.fillStyle = '#F2A35E'
    g.beginPath()
    g.roundRect(80, top, W - 160, 170, 48)
    g.fill()
    g.fillStyle = '#1F2A40'
    g.textAlign = 'left'
    g.font = `600 52px ${FONT}`
    g.fillText('OT เดือนนี้', 135, top + 103)
    g.textAlign = 'right'
    g.font = `700 84px ${FONT}`
    g.fillText(c.hours, W - 135, top + 113)
  }
  g.textAlign = 'center'
  g.fillStyle = '#C9D1E0'
  g.font = `400 40px ${FONT}`
  g.fillText('MyOT จด OT วันละไม่กี่วินาที', W / 2, H - 75)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('โหลดรูปไม่สำเร็จ'))
    img.src = src
  })
}

export const toPngFile = (canvas: HTMLCanvasElement): Promise<File> =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(new File([b], 'myot.png', { type: 'image/png' })) : reject(new Error('สร้างรูปไม่สำเร็จ'))), 'image/png'),
  )
