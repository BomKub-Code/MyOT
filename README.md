# MyOT · บันทึก OT

แอปบนมือถือ (PWA) สำหรับจดชั่วโมง OT และดูรายได้ของตัวเอง รองรับทั้งเงินเดือนและค่าแรงรายวัน

เว็บจริง: https://myot-pi.vercel.app

## ที่ใช้

React · TypeScript · Vite · Tailwind CSS · Supabase (ล็อกอิน Google + ฐานข้อมูล) · Vercel

## เริ่มต้นใช้งาน

ต้องมี Node.js 24

```bash
npm ci
npm run dev
```

ถ้ายังไม่มีไฟล์ `.env.local` แอปจะเปิดเป็น**โหมดทดลอง** เก็บข้อมูลในเครื่อง ไม่ต้องมี Supabase

### ต่อกับ Supabase

1. คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ URL กับ publishable key (ห้าม commit ไฟล์นี้)
2. โปรเจกต์ใหม่: รัน `supabase/schema.sql` ใน SQL Editor
3. เปิดการล็อกอินด้วย Google ใน Authentication › Providers และเพิ่ม URL ของแอปใน Redirect URLs

ค่าเดียวกันสองตัวต้องตั้งใน Environment Variables ของ Vercel ด้วย

### แก้โครงสร้างฐานข้อมูล

- เพิ่มไฟล์ใหม่ใน `supabase/migrations/` และแก้ `supabase/schema.sql` ให้ตรงกัน
- โปรเจกต์ที่มีข้อมูลอยู่แล้ว ต้องรันไฟล์ migration เอง การ deploy ไม่ได้รันให้
- รัน migration ก่อนปล่อยโค้ดที่ใช้คอลัมน์ใหม่เข้า `main`

## คำสั่ง

| คำสั่ง | ทำอะไร |
|---|---|
| `npm run dev` | เปิดเซิร์ฟเวอร์สำหรับพัฒนา |
| `npm test` | รันเทสต์ |
| `npm run lint` | ตรวจโค้ด |
| `npm run build` | ตรวจ type และ build |
| `npm run preview` | เปิดดูผลที่ build แล้ว |
| `npm run icons` | สร้างไอคอนใหม่จากโลโก้ |

## โครงสร้างโค้ด

| โฟลเดอร์ | เนื้อหา |
|---|---|
| `src/domain` | กติกาการคำนวณเงิน รอบ และวันที่ (ไม่ผูกกับหน้าจอ) |
| `src/data` | อ่าน/เขียนข้อมูล ทั้ง Supabase, ในเครื่อง และออฟไลน์ |
| `src/features` | ชิ้นส่วนหน้าจอแยกตามเรื่อง |
| `src/pages` | หนึ่งไฟล์ต่อหนึ่งหน้า |
| `src/components` | ชิ้นส่วนที่ใช้ร่วมกัน |

## ขั้นตอนทำงาน

1. แตกกิ่งจาก `Dev` (เช่น `feature/...` หรือ `fix/...`)
2. เปิด PR เข้า `Dev` แล้วรอ CI ผ่าน (lint, เทสต์, build)
3. นำ `Dev` เข้า `main` → Vercel deploy ขึ้นเว็บจริงอัตโนมัติ
