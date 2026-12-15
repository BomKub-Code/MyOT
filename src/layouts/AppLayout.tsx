import { useEffect, ViewTransition } from 'react'
import { Outlet } from 'react-router'
import BottomNav from '../components/BottomNav'
import SyncStatus from '../components/SyncStatus'
import { usePrefetchData, useRecordVisit } from '../data/queries'
import { PAGE_TRANSITION } from '../lib/navDirection'
import { prefetchPages } from '../router'

/** โครงหน้าหลัก 4 แท็บ: เนื้อหา + เมนู ล่างบนมือถือ ซ้ายบนจอกว้าง (เมนูอยู่นอก ViewTransition จึงไม่ขยับตอนเปลี่ยนหน้า) */
export default function AppLayout() {
  // เปิดหน้าแรกเสร็จแล้วค่อยโหลดหน้าอื่นไว้ล่วงหน้า
  useEffect(prefetchPages, [])
  usePrefetchData()
  useRecordVisit()

  return (
    <>
      <main className="px-4 pt-5 pb-28 wide:pl-[calc(5.5rem+1.25rem)] wide:pr-5 wide:pb-8 pad:pt-8">
        <div className="mx-auto max-w-md duo:max-w-4xl">
        <SyncStatus />
        <ViewTransition default={PAGE_TRANSITION} enter={PAGE_TRANSITION}>
          <div>
            <Outlet />
          </div>
        </ViewTransition>
        </div>
      </main>
      <BottomNav />
    </>
  )
}
