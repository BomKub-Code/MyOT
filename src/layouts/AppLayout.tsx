import { useEffect, ViewTransition } from 'react'
import { Outlet } from 'react-router'
import BottomNav from '../components/BottomNav'
import { usePrefetchData, useRecordVisit } from '../data/queries'
import RecordProvider from '../features/record/RecordProvider'
import { PAGE_TRANSITION } from '../lib/navDirection'
import { prefetchPages } from '../router'

/** โครงหน้าหลัก: เนื้อหา + เมนู ล่างบนมือถือ ซ้ายบนจอกว้าง (เมนูอยู่นอก ViewTransition จึงไม่ขยับตอนเปลี่ยนหน้า) */
export default function AppLayout() {
  // เปิดหน้าแรกเสร็จแล้วค่อยโหลดหน้าอื่นไว้ล่วงหน้า
  useEffect(prefetchPages, [])
  usePrefetchData()
  useRecordVisit()

  return (
    <RecordProvider>
      <main className="relative px-[18px] pt-5 pb-44 wide:pr-6 wide:pb-24 wide:pl-[calc(5.5rem+1.5rem)]">
        <ViewTransition default={PAGE_TRANSITION} enter={PAGE_TRANSITION}>
          <div className="mx-auto max-w-md duo:max-w-5xl">
            <Outlet />
          </div>
        </ViewTransition>
      </main>
      <BottomNav />
    </RecordProvider>
  )
}
