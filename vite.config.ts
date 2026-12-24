import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // ฟีเจอร์ 8: ติดตั้งเป็นแอปบนมือถือ และเปิดได้ตอนไม่มีเน็ต
    VitePWA({
      registerType: 'prompt', // มีเวอร์ชันใหม่ → ถามผู้ใช้ก่อนรีโหลด (กันข้อมูลที่กำลังกรอกหาย)
      injectRegister: false, // ลงทะเบียนเองใน PwaUpdater
      // ไอคอนสร้างจากโลโก้ด้วย npm run icons (scripts/make-icons.mjs)
      manifest: {
        name: 'MyOT',
        short_name: 'MyOT',
        description: 'MyOT – จดชั่วโมง OT และดูรายได้ของตัวเอง',
        lang: 'th',
        id: '/record', // คงตัวตนเดิมของแอปที่ติดตั้งไปแล้ว
        start_url: '/home',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#E8EBF1',
        theme_color: '#E8EBF1',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // แยกไลบรารีออกจากโค้ดแอป: ไลบรารีไม่ค่อยเปลี่ยน ตอนอัปเดตแอปจึงไม่ต้องโหลดใหม่
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
          ],
        },
      },
    },
  },
})
