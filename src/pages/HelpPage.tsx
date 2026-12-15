import { Link } from 'react-router'
import { IconChevronDown, IconChevronLeft } from '../components/icons'
import { useProfileQuery } from '../data/queries'
import { DAY_POINTS, MAX_LEVEL, OT_HOUR_POINTS, TITLES } from '../domain/level'
import type { PayType } from '../domain/types'

/** คำถามที่เจอบ่อย คำตอบตามแบบการจ่ายของผู้ใช้ */
function faqs(payType: PayType): { q: string; a: string[] }[] {
  const daily = payType === 'daily'
  return [
    {
      q: 'โอทีของฉันใส่ช่องไหน',
      a: [
        'ทำต่อหลังเลิกงานวันปกติ: 1.5 เท่า',
        `ทำงานวันหยุด: ${daily ? '2' : '1'} เท่า`,
        'ทำต่อหลังเลิกงานในวันหยุด: 3 เท่า',
        'ถ้าบริษัทจ่ายต่างจากนี้ กด “แสดงทุกเรท” ในหน้าบันทึก',
      ],
    },
    {
      q: 'ลืมลงวันก่อน ทำยังไง',
      a: ['แตะ + ในหน้าหลัก หรือเปิดปฏิทินแล้วแตะวันที่มีกรอบ ใส่ชั่วโมงแล้วกดบันทึก ลงย้อนได้ถึงรอบเงินเดือนที่เริ่มใช้แอป'],
    },
    {
      q: 'วันหยุดหรือวันลาต้องลงไหม',
      a: [
        daily
          ? 'ถ้าปกติเป็นวันทำงานแต่ไม่ได้ไป ต้องลง เพราะแอปนับวันทำงานที่ยังไม่บันทึกเป็นวันที่ได้ค่าแรง'
          : 'ไม่ลงก็ได้ เงินเดือนไม่เปลี่ยน แต่ลงไว้จะดูย้อนหลังในปฏิทินได้ง่ายขึ้น',
      ],
    },
    { q: 'ดูเงินที่จะได้รอบนี้ตรงไหน', a: ['แตะ “หน้าหลัก” ในเมนู จะเห็นยอดรวม ที่มาของเงิน และวันที่เงินเข้า'] },
    {
      q: 'Level คิดจากอะไร',
      a: [
        `ลงวันทำงาน 1 วันได้ ${DAY_POINTS} แต้ม โอที 1 ชม. ได้ ${OT_HOUR_POINTS} แต้ม วันลาและวันหยุดไม่ได้แต้มแต่ไม่ถูกหัก`,
        `มี ${MAX_LEVEL} Level ช่วงแรกเลื่อนเร็ว ช่วงหลังใช้แต้มมากขึ้น ชื่อเปลี่ยนทุก 10 Level`,
        TITLES.map((t) => `Lv.${t.from} ${t.name}`).join(' · '),
      ],
    },
    {
      q: 'บริษัทเลื่อนวันตัดรอบเดือนนี้',
      a: ['ในหน้าหลัก แตะกรอบวันที่ใต้ชื่อเดือน แล้วเลือกวันตัดใหม่ เปลี่ยนเฉพาะรอบนั้น'],
    },
    {
      q: 'ทำไมยอดไม่ตรงกับสลิป',
      a: ['ยอดในแอปเป็นการประมาณก่อนหักภาษีและประกันสังคม ลองเช็กวันตัดรอบ รายได้หลัก และรายได้อื่นในตั้งค่าก่อน'],
    },
  ]
}

/** ตั้งค่า › วิธีใช้ */
export default function HelpPage() {
  const payType = useProfileQuery().data?.payType ?? 'monthly'
  return (
    <main className="mx-auto flex max-w-md pad:max-w-xl pad:pt-10 flex-col gap-4 px-4 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <header className="flex flex-col gap-1 px-1">
        <Link to="/settings" className="btn-tap mb-2 flex min-h-11 items-center gap-1 self-start rounded-full pr-4 pl-2.5">
          <IconChevronLeft />
          ตั้งค่า
        </Link>
        <h1 className="text-[26px] leading-snug font-bold">วิธีใช้</h1>
      </header>
      <Link to="/record?guide=1" className="flex min-h-14 items-center justify-center rounded-2xl bg-sage-600 text-[17px] font-semibold text-white">
        ดูไกด์ทีละขั้นอีกครั้ง
      </Link>
      <h2 className="mt-1 px-1 text-[17px] font-semibold">คำถามที่เจอบ่อย</h2>
      <div className="flex flex-col gap-2.5">
        {faqs(payType).map(({ q, a }, i) => (
          <details key={q} name="faq" open={i === 0} className="group rounded-2xl border-[1.5px] border-icon bg-card open:border-sage-600">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2.5 rounded-2xl py-3 pr-3.5 pl-4 font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{q}</span>
              <IconChevronDown className="shrink-0 text-sage-700 transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-4 pb-4 leading-relaxed text-ink-2">
              {a.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </details>
        ))}
      </div>
    </main>
  )
}
