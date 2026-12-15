// สร้างไอคอนทุกขนาดจากโลโก้ต้นฉบับ · เปลี่ยนโลโก้แล้วรัน: npm run icons
// กรอบตัด (crop) ตั้งตามตำแหน่งตัวคนใน public/MyOT_LOGO.jpeg ขนาด 1024×1024 ถ้ารูปใหม่วางไม่เหมือนเดิมต้องปรับ
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import ico from 'sharp-ico'

const SOURCE = 'public/MyOT_LOGO.jpeg'
const square = (cx, cy, size) => ({ left: Math.round(cx - size / 2), top: Math.round(cy - size / 2), width: size, height: size })
const BODY = square(512, 520, 720) // เต็มตัว ขอบพอดี
const BODY_SAFE = square(512, 520, 840) // เผื่อขอบให้ Android ตัดเป็นวงกลมได้ไม่โดนตัวคน
const FACE = square(572, 322, 270) // เฉพาะหน้า สำหรับไอคอนเล็กมาก

const cut = (crop, size) => sharp(SOURCE).extract(crop).resize(size, size, { kernel: 'lanczos3' })
const png = (crop, size, file) => cut(crop, size).png({ palette: true, quality: 90 }).toFile(file)

await Promise.all([
  png(FACE, 64, 'public/pwa-64x64.png'),
  png(BODY, 192, 'public/pwa-192x192.png'),
  png(BODY, 512, 'public/pwa-512x512.png'),
  png(BODY_SAFE, 512, 'public/maskable-icon-512x512.png'),
  png(BODY, 180, 'public/apple-touch-icon-180x180.png'),
  cut(BODY, 384).webp({ quality: 88 }).toFile('src/assets/logo.webp'), // หน้าเข้าสู่ระบบ
  cut(FACE, 264).webp({ quality: 86 }).toFile('src/assets/face.webp'), // รูปโปรไฟล์ตัวละคร
])
const faces = await Promise.all([16, 32, 48].map((s) => cut(FACE, s).png().toBuffer()))
await writeFile('public/favicon.ico', ico.encode(faces))
