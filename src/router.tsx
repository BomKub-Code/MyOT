import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from './layouts/AppLayout'
import RequireAuth from './layouts/RequireAuth'
import PlaceholderPage from './pages/PlaceholderPage'
import SettingsPage from './pages/SettingsPage'

export const router = createBrowserRouter([
  {
    Component: RequireAuth,
    children: [
      { path: 'setup', element: <main className="mx-auto max-w-md px-4 pt-7"><PlaceholderPage title="ตั้งค่ารายได้ของคุณ" feature="ฟีเจอร์ 2" /></main> },
      {
        Component: AppLayout,
        children: [
          { index: true, element: <Navigate to="/record" replace /> },
          { path: 'record', element: <PlaceholderPage title="บันทึกวันนี้" feature="ฟีเจอร์ 3" /> },
          { path: 'calendar', element: <PlaceholderPage title="ปฏิทิน" feature="ฟีเจอร์ 4" /> },
          { path: 'summary', element: <PlaceholderPage title="สรุปรอบเงินเดือน" feature="ฟีเจอร์ 5" /> },
          { path: 'settings', Component: SettingsPage },
        ],
      },
      { path: '*', element: <Navigate to="/record" replace /> },
    ],
  },
])
