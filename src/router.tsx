import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import AppSplash from './components/AppSplash'
import AppLayout from './layouts/AppLayout'
import RequireAuth from './layouts/RequireAuth'
import RequireProfile from './layouts/RequireProfile'

/**
 * แต่ละหน้าแยกเป็นไฟล์ของตัวเอง โหลดเมื่อจะเปิดหน้านั้น → เปิดแอปครั้งแรกเร็วขึ้น
 * (หน้าเข้าสู่ระบบอยู่ในไฟล์หลัก เพราะเป็นหน้าแรกที่ผู้ใช้ใหม่เห็น)
 * React Router รอให้ไฟล์โหลดเสร็จก่อนค่อยเปลี่ยนหน้า จึงไม่มีหน้าว่างแวบขึ้นมา
 */
export const pages = {
  setup: () => import('./pages/SetupPage'),
  record: () => import('./pages/RecordPage'),
  calendar: () => import('./pages/CalendarPage'),
  summary: () => import('./pages/SummaryPage'),
  settings: () => import('./pages/SettingsPage'),
  editIncome: () => import('./pages/EditIncomePage'),
  welcome: () => import('./pages/WelcomePage'),
  editProfile: () => import('./pages/EditProfilePage'),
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

export const router = createBrowserRouter([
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
          { path: 'settings/profile', lazy: lazyPage(pages.editProfile) },
          { path: 'settings/help', lazy: lazyPage(pages.help) },
          { path: 'settings/delete-account', lazy: lazyPage(pages.deleteAccount) },
          {
            Component: AppLayout,
            children: [
              { index: true, element: <Navigate to="/record" replace /> },
              // ฟีเจอร์ 3: บันทึกวันนี้ / ย้อนหลัง / แก้ไข
              { path: 'record', lazy: lazyPage(pages.record) },
              { path: 'record/:date', lazy: lazyPage(pages.record) },
              // ฟีเจอร์ 4: ปฏิทินรายเดือน แตะวันเพื่อแก้ไข
              { path: 'calendar', lazy: lazyPage(pages.calendar) },
              // ฟีเจอร์ 5: สรุปรอบเงินเดือน
              { path: 'summary', lazy: lazyPage(pages.summary) },
              // ฟีเจอร์ 6: ตั้งค่า
              { path: 'settings', lazy: lazyPage(pages.settings) },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/record" replace /> },
    ],
  },
])
