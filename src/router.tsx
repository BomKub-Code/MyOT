import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from './layouts/AppLayout'
import RequireAuth from './layouts/RequireAuth'
import RequireProfile from './layouts/RequireProfile'
import CalendarPage from './pages/CalendarPage'
import PlaceholderPage from './pages/PlaceholderPage'
import RecordRoute from './pages/RecordPage'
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
          // ฟีเจอร์ 6: หน้าแก้ไขรายได้ (เต็มจอ ไม่มีเมนูล่าง)
          { path: 'settings/income', Component: EditIncomePage },
          {
            Component: AppLayout,
            children: [
              { index: true, element: <Navigate to="/record" replace /> },
              // ฟีเจอร์ 3: บันทึกวันนี้ / ย้อนหลัง / แก้ไข
              { path: 'record', Component: RecordRoute },
              { path: 'record/:date', Component: RecordRoute },
              // ฟีเจอร์ 4: ปฏิทินรายเดือน แตะวันเพื่อแก้ไข
              { path: 'calendar', Component: CalendarPage },
              { path: 'summary', element: <PlaceholderPage title="สรุปรอบเงินเดือน" feature="ฟีเจอร์ 5" /> },
              // ฟีเจอร์ 6: ตั้งค่า
              { path: 'settings', Component: SettingsPage },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/record" replace /> },
    ],
  },
])
