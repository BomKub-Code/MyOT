import { Navigate, useLocation } from 'react-router'

/** ลิงก์เก่า /summary?d=… ไปหน้าหลัก รอบเดิม */
export default function OldSummaryLink() {
  return <Navigate to={`/home${useLocation().search}`} replace />
}
