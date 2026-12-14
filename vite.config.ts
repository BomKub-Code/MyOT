import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { minimal2023Preset } from '@vite-pwa/assets-generator/config'

const ICON_BG = '#4E7A63'
// ไอคอนต้นฉบับเต็มกรอบอยู่แล้ว (ระบบมือถือจะตัดมุมเอง) จึงไม่ต้องเว้นขอบ และพื้นหลังเป็นสีเขียวเดียวกัน
const iconPreset = {
  ...minimal2023Preset,
  maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: ICON_BG } },
  apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: ICON_BG } },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // ฟีเจอร์ 8: ติดตั้งเป็นแอปบนมือถือ และเปิดได้ตอนไม่มีเน็ต
    VitePWA({
      registerType: 'prompt', // มีเวอร์ชันใหม่ → ถามผู้ใช้ก่อนรีโหลด (กันข้อมูลที่กำลังกรอกหาย)
      injectRegister: false, // ลงทะเบียนเองใน PwaUpdater
      pwaAssets: {
        image: 'public/pwa-icon.svg',
        preset: iconPreset,
        overrideManifestIcons: true,
        injectThemeColor: false,
      },
      manifest: {
        name: 'บันทึก OT',
        short_name: 'บันทึก OT',
        description: 'จดชั่วโมงโอทีและดูรายได้ของตัวเอง',
        lang: 'th',
        start_url: '/record',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F6F5F1',
        theme_color: '#F6F5F1',
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
