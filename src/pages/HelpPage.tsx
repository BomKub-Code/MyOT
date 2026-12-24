import { Link } from 'react-router'
import { IconChevronDown } from '../components/icons'
import PageHead from '../components/PageHead'
import { useProfileQuery } from '../data/queries'
import { CHECKIN_POINTS, DAY_POINTS, MAX_LEVEL, OT_HOUR_POINTS, TITLES } from '../domain/level'
import { RANK_HOURS_PER_DAY } from '../domain/leaderboard'
import type { PayType } from '../domain/types'

/** คำถามที่เจอบ่อย คำตอบตามแบบการจ่ายของผู้ใช้ */
function faqs(payType: PayType): { q: string; a: string[] }[] {
  const daily = payType === 'daily'
  return [
    {
      q: 'OT ของฉันใส่ช่องไหน',
      a: [
        'ทำต่อหลังเลิกงานวันปกติ: 1.5 เท่า',
        `ทำงานวันหยุด: ${daily ? '2' : '1'} เท่า`,
        'ทำต่อหลังเลิกงานในวันหยุด: 3 เท่า',
        'แอปเลือกเรทให้ตามนี้ ถ้าบริษัทจ่ายต่างออกไป กด “เปลี่ยนเรท” ตอนใส่ชั่วโมง',
      ],
    },
    {
      q: 'ลืมลงวันก่อน ทำยังไง',
      a: ['เปิดปฏิทิน แตะวันที่เป็นกรอบเส้นประ แล้วกด “ลงบันทึก” ลงย้อนได้ถึง 12 เดือนก่อนวันที่เริ่มใช้แอป'],
    },
    {
      q: 'รู้ว่าจะมี OT ลงล่วงหน้าได้ไหม',
      a: [
        'ได้ เปิดปฏิทิน แตะวันที่ยังไม่ถึง แล้วกด “ลงล่วงหน้า” ลงได้ถึงสิ้นรอบเงินเดือนหน้า',
        'ยอดเงิน ชั่วโมงรวม และ Level จะนับให้เมื่อถึงวันนั้น ถ้า OT ถูกยกเลิก กลับมาแก้หรือลบได้',
      ],
    },
    {
      q: 'ลงหลายวันทีเดียวได้ไหม',
      a: ['ได้ เปิดปฏิทิน กด “ลงหลายวันพร้อมกัน” เลือกวันที่เหมือนกัน แล้วใส่ชั่วโมงครั้งเดียว ถ้าลงผิด กด “ยกเลิก” ในข้อความที่ขึ้นมาได้ทั้งชุด'],
    },
    {
      q: 'วันหยุดหรือวันลาต้องลงไหม',
      a: [
        daily
          ? 'ถ้าปกติเป็นวันทำงานแต่ไม่ได้ไป ต้องลง เพราะแอปนับวันทำงานที่ยังไม่บันทึกเป็นวันที่ได้ค่าแรง'
          : 'วันหยุดไม่ลงก็ได้ เงินเดือนไม่เปลี่ยน แต่ถ้าลาแบบไม่ได้เงิน ให้ลงไว้ แอปจะหักเงินเดือนวันละ 1/30 ให้',
        'ลาได้เงิน เช่น ลาป่วยที่บริษัทจ่าย เลือก “ลาได้เงิน” ถ้าไม่จ่าย เลือก “ลาไม่ได้เงิน”',
      ],
    },
    {
      q: 'ไม่อยากใส่เงินเดือนได้ไหม',
      a: [
        'ได้ ลง OT ดูปฏิทิน และ Level ได้ครบ แค่ไม่เห็นยอดเงิน ใส่ทีหลังเมื่อไหร่ก็ได้ แอปจะคิดเงินจากชั่วโมงที่ลงไว้แล้วให้ด้วย',
        'ถ้าใส่แล้วอยากลบ ไปที่ ฉัน › รายได้และรอบเงินเดือน แล้วกด “ลบ…ออกจากแอป” ชั่วโมงยังอยู่ครบ',
      ],
    },
    { q: 'ดูเงินที่จะได้รอบนี้ตรงไหน', a: ['แตะ “หน้าหลัก” ในเมนู จะเห็นยอดรวม ที่มาของเงิน และวันที่เงินเข้า', 'ตัดรอบแล้วแต่เงินยังไม่ออก ยอดใหญ่จะเป็นของรอบที่รอเงินเข้าก่อน รอบใหม่อยู่การ์ดถัดลงมา'] },
    {
      q: 'Level คิดจากอะไร',
      a: [
        `ลงวันทำงาน 1 วันได้ ${DAY_POINTS} แต้ม OT 1 ชม. ได้ ${OT_HOUR_POINTS} แต้ม วันลาและวันหยุดไม่ได้แต้มวันทำงานแต่ไม่ถูกหัก`,
        `บันทึกของวันนี้ (มีหรือไม่มี OT ก็ได้) ได้แต้มเช็กอินอีก ${CHECKIN_POINTS} แต้ม วันละครั้ง ลบแล้วลงใหม่ไม่ได้ซ้ำ`,
        `มี ${MAX_LEVEL} Level ช่วงแรกเลื่อนเร็ว ช่วงหลังใช้แต้มมากขึ้น ฉายาเปลี่ยนทุก 10 Level`,
        TITLES.map((t) => `Lv.${t.from} ${t.name}`).join(' · '),
      ],
    },
    {
      q: 'อันดับคิดยังไง ใครเห็นฉันบ้าง',
      a: [
        `แต้มเท่ากับ Level แต่นับ OT ไม่เกินวันละ ${RANK_HOURS_PER_DAY} ชม. เดือนใหม่เริ่มนับใหม่`,
        'ถ้าไม่กดเข้าร่วม ไม่มีใครเห็นคุณ ถ้าเข้าร่วม คนอื่นเห็นแค่ชื่อที่ตั้ง Level แต้ม และชั่วโมง OT รวม ไม่เห็นเงินหรือวันลา',
      ],
    },
    {
      q: 'เดือนนี้เงินออกหรือตัดรอบไม่ตรงวัน',
      a: [
        'เปิดปฏิทิน แตะวันที่เงินออกจริง แล้วแตะ “ตั้งเป็นวันเงินออก” วันตัดรอบก็ทำแบบเดียวกัน เปลี่ยนเฉพาะรอบนั้น',
        'วันตัดรอบเลื่อนได้ไม่เกิน 7 วัน วันเงินออกไม่เกิน 10 วัน จากวันปกติ',
        'ถ้าเปลี่ยนทุกเดือน แก้ที่ ฉัน › รายได้และรอบเงินเดือน',
      ],
    },
    {
      q: 'ทำไมยอดไม่ตรงกับสลิป',
      a: [
        'ยอดในแอปเป็นการประมาณ ถ้ายังไม่ได้ใส่ประกันสังคม กองทุน หรือภาษี ให้ใส่ที่ ฉัน › รายการหัก',
        'ถ้ายังไม่ตรง ลองเช็กวันตัดรอบ รายได้หลัก และรายได้อื่นที่ ฉัน › รายได้และรอบเงินเดือน',
      ],
    },
  ]
}

/** ฉัน › วิธีใช้ */
export default function HelpPage() {
  const payType = useProfileQuery().data?.payType ?? 'monthly'
  return (
    <main className="mx-auto flex max-w-md pad:max-w-xl pad:pt-10 flex-col gap-4 px-[18px] pt-[18px] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <PageHead to="/settings" back="กลับไปหน้าฉัน" title="วิธีใช้" />
      <Link to="/record?guide=1" className="flex min-h-14 items-center justify-center rounded-2xl bg-act text-[17px] font-bold text-on-act">
        ดูไกด์หน้าลงแบบละเอียด
      </Link>
      <h2 className="mt-1 px-1 text-[17px] font-semibold">คำถามที่เจอบ่อย</h2>
      <div className="flex flex-col gap-2.5">
        {faqs(payType).map(({ q, a }, i) => (
          <details key={q} name="faq" open={i === 0} className="group rounded-2xl border-[1.5px] border-icon bg-card open:border-brand-600">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2.5 rounded-2xl py-3 pr-3.5 pl-4 font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{q}</span>
              <IconChevronDown className="shrink-0 text-brand-700 transition-transform group-open:rotate-180" />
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
