import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import AppSplash from './components/AppSplash'
import AppLayout from './layouts/AppLayout'
import OldSummaryLink from './layouts/OldSummaryLink'
import RequireAuth from './layouts/RequireAuth'
import RequireProfile from './layouts/RequireProfile'

/**
 * แต่ละหน้าแยกเป็นไฟล์ของตัวเอง โหลดเมื่อจะเปิดหน้านั้น → เปิดแอปครั้งแรกเร็วขึ้น
 * (หน้าเข้าสู่ระบบอยู่ในไฟล์หลัก เพราะเป็นหน้าแรกที่ผู้ใช้ใหม่เห็น)
 * React Router รอให้ไฟล์โหลดเสร็จก่อนค่อยเปลี่ยนหน้า จึงไม่มีหน้าว่างแวบขึ้นมา
 */
export const pages = {
  privacy: () => import('./pages/PrivacyPage'),
  home: () => import('./pages/HomePage'),
  setup: () => import('./pages/SetupPage'),
  record: () => import('./pages/RecordPage'),
  calendar: () => import('./pages/CalendarPage'),
  settings: () => import('./pages/SettingsPage'),
  editIncome: () => import('./pages/EditIncomePage'),
  deduct: () => import('./pages/DeductPage'),
  welcome: () => import('./pages/WelcomePage'),
  editProfile: () => import('./pages/EditProfilePage'),
  rank: () => import('./pages/RankPage'),
  share: () => import('./pages/SharePage'),
  look: () => import('./pages/LookPage'),
  level: () => import('./pages/LevelPage'),
  avatar: () => import('./pages/AvatarPage'),
  help: () => import('./pages/HelpPage'),
  deleteAccount: () => import('./pages/DeleteAccountPage'),
}
const lazyPage = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default })

/** หลังแอปเปิดเสร็จและเครื่องว่าง ค่อยโหลดหน้าที่เหลือไว้ล่วงหน้า → กดแท็บแล้วเปิดทันที */
export function prefetchPages() {
  const run = () => Object.values(pages).forEach((load) => void load().catch(() => {}))
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 3000 })
  else setTimeout(run, 1500)
}

/**
 * แอปที่ติดตั้งไว้ก่อนมีหน้าหลักจะเปิดมาที่ /record เสมอ (iPhone ไม่อัปเดตหน้าเริ่มต้นให้)
 * เปิดแอปครั้งแรกของรอบ → พาไปหน้าหลัก · รีโหลดระหว่างใช้ไม่โดน
 */
function openInstalledAppAtHome() {
  const KEY = 'myot:opened'
  const opened = sessionStorage.getItem(KEY) !== null
  sessionStorage.setItem(KEY, '1')
  const installed =
    window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  if (!opened && installed && location.pathname === '/record' && !location.search) history.replaceState(null, '', '/home')
}
openInstalledAppAtHome()

export const router = createBrowserRouter([
  // เปิดอ่านได้โดยไม่ต้องเข้าสู่ระบบ
  { path: '/privacy', lazy: lazyPage(pages.privacy), HydrateFallback: AppSplash },
  {
    Component: RequireAuth,
    HydrateFallback: AppSplash,
    children: [
      // ฟีเจอร์ 2: ผู้ใช้ใหม่ตั้งค่ารายได้ก่อน
      { path: 'setup', lazy: lazyPage(pages.setup) },
      // ผู้ใช้เดิมที่ยังไม่มีชื่อ: ถามครั้งเดียว
      { path: 'welcome', lazy: lazyPage(pages.welcome) },
      {
        Component: RequireProfile,
        children: [
          // ฟีเจอร์ 6: หน้าแก้ไขรายได้ (เต็มจอ ไม่มีเมนูล่าง)
          { path: 'settings/income', lazy: lazyPage(pages.editIncome) },
          { path: 'settings/deductions', lazy: lazyPage(pages.deduct) },
          { path: 'settings/profile', lazy: lazyPage(pages.editProfile) },
          { path: 'level/rank', lazy: lazyPage(pages.rank) },
          { path: 'level/share', lazy: lazyPage(pages.share) },
          { path: 'settings/look', lazy: lazyPage(pages.look) },
          { path: 'level', lazy: lazyPage(pages.level) },
          { path: 'settings/avatar', lazy: lazyPage(pages.avatar) },
          { path: 'settings/help', lazy: lazyPage(pages.help) },
          { path: 'settings/delete-account', lazy: lazyPage(pages.deleteAccount) },
          {
            Component: AppLayout,
            children: [
              { index: true, element: <Navigate to="/home" replace /> },
              // หน้าหลัก: วันนี้ + สรุปรอบเงินเดือน (เดิมคือ /summary)
              { path: 'home', lazy: lazyPage(pages.home) },
              { path: 'summary', element: <OldSummaryLink /> },
              // ลงแบบละเอียด: หลายเรท หมายเหตุ ลบ (ปกติใช้แผ่นลงบันทึก)
              { path: 'record', lazy: lazyPage(pages.record) },
              { path: 'record/:date', lazy: lazyPage(pages.record) },
              // ฟีเจอร์ 4: ปฏิทินรายเดือน แตะวันเพื่อแก้ไข
              { path: 'calendar', lazy: lazyPage(pages.calendar) },
              // ฟีเจอร์ 6: ตั้งค่า
              { path: 'settings', lazy: lazyPage(pages.settings) },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/home" replace /> },
    ],
  },
])
