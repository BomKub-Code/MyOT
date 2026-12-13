import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

if (!url || !key) {
  throw new Error(
    'ยังไม่ได้ตั้งค่า Supabase: คัดลอก .env.example เป็น .env.local แล้วใส่ VITE_SUPABASE_URL และ VITE_SUPABASE_PUBLISHABLE_KEY',
  )
}

export const supabase = createClient(url, key)
