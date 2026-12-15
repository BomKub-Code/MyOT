import { AuthClient } from '@supabase/auth-js'
import { PostgrestClient } from '@supabase/postgrest-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/**
 * ตัวเชื่อม Supabase แบบเบา: ใช้แค่ระบบล็อกอิน (auth) กับฐานข้อมูล (REST)
 * แทน createClient() ตัวเต็ม ซึ่งพ่วง realtime / storage / functions ที่แอปไม่ได้ใช้มาด้วย
 * ตั้งค่าให้เหมือน supabase-js ทุกอย่าง (storageKey เดิม → คนที่ล็อกอินอยู่แล้วไม่หลุด)
 */
function createLightClient(supabaseUrl: string, supabaseKey: string) {
  const base = new URL(supabaseUrl)
  const auth = new AuthClient({
    url: new URL('auth/v1', base).href,
    headers: { Authorization: `Bearer ${supabaseKey}`, apikey: supabaseKey },
    storageKey: `sb-${base.hostname.split('.')[0]}-auth-token`,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'implicit',
  })

  // ทุกคำขอฐานข้อมูลแนบ token ของผู้ใช้ที่ล็อกอินอยู่ (RLS ใช้ token นี้แยกข้อมูลแต่ละคน)
  const fetchWithAuth: typeof fetch = async (input, init) => {
    const { data } = await auth.getSession()
    const headers = new Headers(init?.headers)
    if (!headers.has('apikey')) headers.set('apikey', supabaseKey)
    if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${data.session?.access_token ?? supabaseKey}`)
    return fetch(input, { ...init, headers })
  }
  const rest = new PostgrestClient(new URL('rest/v1', base).href, { fetch: fetchWithAuth })

  return { auth, from: rest.from.bind(rest), rpc: rest.rpc.bind(rest) }
}

export type Db = ReturnType<typeof createLightClient>

/** null เมื่อยังไม่ได้ใส่ค่าใน .env.local (แอปจะใช้โหมดทดลอง เก็บข้อมูลในเครื่อง) */
export const supabase: Db | null = url && key ? createLightClient(url, key) : null

export const isSupabaseConfigured = supabase !== null
