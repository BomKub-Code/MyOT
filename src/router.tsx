import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from './layouts/AppLayout'
import RequireAuth from './layouts/RequireAuth'
import RequireProfile from './layouts/RequireProfile'
import PlaceholderPage from './pages/PlaceholderPage'
import SettingsPage from './pages/SettingsPage'
import SetupPage from './pages/SetupPage'

export const router = createBrowserRouter([
  {
    Component: RequireAuth,
    children: [
      // ฟีเจอร์ 2: ผู้ใช้ใหม่ตั้งค่ารายได้ก่อน
      { path: 'setup', Component: SetupPage },
      {
        Component: RequireProfile,
        children: [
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
        ],
      },
      { path: '*', element: <Navigate to="/record" replace /> },
    ],
  },
])
