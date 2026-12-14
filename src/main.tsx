import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
// ฟอนต์อยู่ในแอปเอง: ไม่ต้องรอเซิร์ฟเวอร์ Google และ PWA เก็บไว้ใช้ตอนออฟไลน์
import '@fontsource/ibm-plex-sans-thai/thai-400.css'
import '@fontsource/ibm-plex-sans-thai/latin-400.css'
import '@fontsource/ibm-plex-sans-thai/thai-500.css'
import '@fontsource/ibm-plex-sans-thai/latin-500.css'
import '@fontsource/ibm-plex-sans-thai/thai-600.css'
import '@fontsource/ibm-plex-sans-thai/latin-600.css'
import '@fontsource/ibm-plex-sans-thai/thai-700.css'
import '@fontsource/ibm-plex-sans-thai/latin-700.css'
import './index.css'
import { AuthProvider } from './auth/AuthProvider'
import PwaUpdater from './components/PwaUpdater'
import { router } from './router'
import { watchSystemTheme } from './lib/theme'

watchSystemTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
      <PwaUpdater />
    </AuthProvider>
  </StrictMode>,
)
