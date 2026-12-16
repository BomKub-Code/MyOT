import { useState } from 'react'
import { IconChevronDown } from '../../components/icons'

/** ตอบข้อกังวลเรื่องเงินเดือนตรงจุดที่ถาม · ต้องตรงกับหน้านโยบายความเป็นส่วนตัวเสมอ */
export default function WhoSees({ word }: { word: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-2xl bg-brand-50 px-4 pt-2.5 pb-1 text-[15px]">
      <p>ใช้คิดเงินให้คุณเท่านั้น ลบออกได้ทุกเมื่อ</p>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2 text-left font-semibold">
        <span className="flex-1">ใครเห็น{word}ฉันบ้าง</span>
        <IconChevronDown size={18} className={`shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="animate-rise-in list-disc pb-2.5 pl-5 leading-relaxed">
          <li>ผู้ใช้คนอื่นไม่เห็น หน้าอันดับก็ไม่มีเงิน</li>
          <li>ไม่ขาย และไม่ส่งให้นายจ้าง</li>
          <li>ผู้ดูแลแอปเปิดดูได้ เฉพาะเมื่อต้องดูแลระบบหรือแก้ปัญหา</li>
        </ul>
      )}
    </div>
  )
}
