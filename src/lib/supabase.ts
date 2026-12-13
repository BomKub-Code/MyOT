import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** null เมื่อยังไม่ได้ใส่ค่าใน .env.local (แอปจะใช้โหมดทดลอง เก็บข้อมูลในเครื่อง) */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

export const isSupabaseConfigured = supabase !== null
