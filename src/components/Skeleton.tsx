/** กล่องสีเทากระพริบเบา ๆ แทนข้อมูลที่ยังไม่มา (ขนาดเท่าของจริง หน้าจึงไม่กระโดด) */
export function Bone({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded-lg bg-fill ${className}`} />
}

/** โครงหน้าทั่วไป: หัวข้อ + การ์ด ใช้ตอนเปิดแอปครั้งแรกบนเครื่องที่ยังไม่มีข้อมูล */
export function PageSkeleton({ cards = [140, 220] }: { cards?: number[] }) {
  return (
    <div aria-busy="true" aria-label="กำลังโหลด" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 px-1">
        <Bone className="h-4 w-36" />
        <Bone className="h-7 w-52" />
      </div>
      <div className="flex flex-col gap-4 duo:grid duo:grid-cols-2 duo:items-start">
      {cards.map((h, i) => (
        <span key={i} aria-hidden="true" style={{ height: h }} className="block animate-pulse rounded-[20px] border border-line bg-card" />
      ))}
      </div>
    </div>
  )
}
