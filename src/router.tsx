import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from './layouts/AppLayout'
import RequireAuth from './layouts/RequireAuth'
import RequireProfile from './layouts/RequireProfile'
import PlaceholderPage from './pages/PlaceholderPage'
import RecordRoute from './pages/RecordPage'
import SettingsPage from './pages/SettingsPage'
import SetupPage from './pages/SetupPage'
import SummaryPage from './pages/SummaryPage'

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
              // ฟีเจอร์ 3: บันทึกวันนี้ / ย้อนหลัง / แก้ไข
              { path: 'record', Component: RecordRoute },
              { path: 'record/:date', Component: RecordRoute },
              { path: 'calendar', element: <PlaceholderPage title="ปฏิทิน" feature="ฟีเจอร์ 4" /> },
              // ฟีเจอร์ 5: สรุปรอบเงินเดือน
              { path: 'summary', Component: SummaryPage },
              { path: 'settings', Component: SettingsPage },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/record" replace /> },
    ],
  },
])
