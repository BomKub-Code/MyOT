import { useEffect, ViewTransition } from 'react'
import { Outlet } from 'react-router'
import BottomNav from '../components/BottomNav'
import SyncStatus from '../components/SyncStatus'
import { usePrefetchData } from '../data/queries'
import { PAGE_TRANSITION } from '../lib/navDirection'
import { prefetchPages } from '../router'

/** โครงหน้าหลัก 4 แท็บ: เนื้อหา + เมนูล่าง (เมนูล่างอยู่นอก ViewTransition จึงไม่ขยับตอนเปลี่ยนหน้า) */
export default function AppLayout() {
  // เปิดหน้าแรกเสร็จแล้วค่อยโหลดหน้าอื่นไว้ล่วงหน้า
  useEffect(prefetchPages, [])
  usePrefetchData()

  return (
    <>
      <main className="mx-auto max-w-md px-4 pt-5 pb-28">
        <SyncStatus />
        <ViewTransition default={PAGE_TRANSITION} enter={PAGE_TRANSITION}>
          <div>
            <Outlet />
          </div>
        </ViewTransition>
      </main>
      <BottomNav />
    </>
  )
}
