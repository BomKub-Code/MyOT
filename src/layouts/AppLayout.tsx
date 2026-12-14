import { Outlet } from 'react-router'
import BottomNav from '../components/BottomNav'
import SyncStatus from '../components/SyncStatus'

/** โครงหน้าหลัก 4 แท็บ: เนื้อหา + เมนูล่าง */
export default function AppLayout() {
  return (
    <>
      <main className="mx-auto max-w-md px-4 pt-5 pb-28">
        <SyncStatus />
        <Outlet />
      </main>
      <BottomNav />
    </>
  )
}
