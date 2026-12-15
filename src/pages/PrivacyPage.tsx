import type { ReactNode } from 'react'
import { useAuth } from '../auth/useAuth'
import PageHead from '../components/PageHead'
import { Card } from '../components/ui'
import { formatThaiDate } from '../domain/dates'
import { CONTACT, PRIVACY_DATE } from '../lib/contact'

/**
 * นโยบายความเป็นส่วนตัว: เปิดได้โดยไม่ต้องเข้าสู่ระบบ
 * เก็บข้อมูลเพิ่ม เปลี่ยนผู้ให้บริการ หรือเปลี่ยนวิธีลบข้อมูล → ต้องแก้หน้านี้และ PRIVACY_DATE ด้วย
 */
export default function PrivacyPage() {
  const { user } = useAuth()
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-[18px] pt-[18px] pb-[max(2.5rem,env(safe-area-inset-bottom))] leading-relaxed pad:max-w-2xl pad:pt-10">
      <PageHead to={user ? '/settings' : '/'} back="กลับ" title="นโยบายความเป็นส่วนตัวของ MyOT" hint={`มีผลตั้งแต่ ${formatThaiDate(PRIVACY_DATE)}`} />

      <Card className="rounded-[20px] px-[18px] py-4">
        <h2 className="mb-2 text-lg font-bold">สรุปสั้น ๆ</h2>
        <List>
          <li>เราเก็บเฉพาะข้อมูลที่ใช้คิด OT และรายได้ให้คุณ และข้อมูลที่ใช้ดูแลแอป</li>
          <li>ผู้ใช้คนอื่นมองไม่เห็นข้อมูลของคุณ</li>
          <li>เราไม่ขายข้อมูล ไม่มีโฆษณา และไม่ส่งให้นายจ้างของคุณ</li>
          <li>คุณลบบัญชีพร้อมข้อมูลได้เองทุกเมื่อ</li>
        </List>
      </Card>

      <Topic title="เราเก็บอะไร และใช้ทำอะไร">
        <dl className="flex flex-col gap-3">
          <Item name="บัญชี Google">ชื่อ อีเมล และลิงก์รูปโปรไฟล์ที่ Google ส่งมา ใช้เข้าสู่ระบบ รูปนี้จะแสดงในแอปเมื่อคุณเลือกใช้เท่านั้น เราไม่เห็นรหัสผ่านของคุณ</Item>
          <Item name="ชื่อที่ให้เราเรียก">ใช้ทักทายในแอป</Item>
          <Item name="รูปโปรไฟล์ (ไม่บังคับ)">
            ถ้าอัปโหลดเอง แอปย่อรูปในเครื่องของคุณก่อนส่ง ตำแหน่งที่ถ่ายจึงไม่ถูกส่งมา ผู้ใช้คนอื่นไม่เห็น และรูปจะถูกลบเมื่อคุณเปลี่ยนไปใช้แบบอื่น
          </Item>
          <Item name="วันเกิด (ไม่บังคับ)">ใช้คิดอายุเพื่อดูภาพรวมว่าผู้ใช้อายุเท่าไหร่ ลบออกได้ที่ ฉัน › ข้อมูลของฉัน</Item>
          <Item name="เพศ (ไม่บังคับ)">ใช้ดูภาพรวมผู้ใช้เท่านั้น ไม่มีผลกับการคิดเงิน เปลี่ยนเป็น “ไม่ระบุ” ได้ที่ ฉัน › ข้อมูลของฉัน</Item>
          <Item name="รายได้">เงินเดือนหรือค่าแรง รายได้อื่น วันตัดรอบ และวันจ่ายเงิน ใช้คำนวณยอด</Item>
          <Item name="บันทึกการทำงาน">วันทำงาน วันหยุด วันลาและประเภทว่าได้เงินหรือไม่ ชั่วโมง OT และหมายเหตุ ใช้คำนวณยอดและ Level</Item>
          <Item name="วันที่เข้าแอป">เก็บแค่ว่าเข้าวันไหน ใช้ดูภาพรวมว่ามีคนใช้แอปมากแค่ไหน</Item>
          <Item name="ข้อมูลทางเทคนิค">เช่น IP และชนิดเบราว์เซอร์ ระบบเก็บเองเพื่อความปลอดภัยและแก้ปัญหา</Item>
        </dl>
        <p>ช่องหมายเหตุพิมพ์อะไรก็ได้ จึงไม่ควรใส่เรื่องสุขภาพ เลขบัตรประชาชน หรือข้อมูลของคนอื่น</p>
      </Topic>

      <Topic title="เราใช้ข้อมูลได้เพราะอะไร">
        <List>
          <li>ข้อมูลบัญชี รายได้ และบันทึก: จำเป็นต่อการให้บริการที่คุณขอใช้</li>
          <li>วันที่เข้าแอปและข้อมูลทางเทคนิค: เพื่อดูแลและปรับปรุงแอปเท่าที่จำเป็น</li>
          <li>วันเกิด เพศ และรูปโปรไฟล์: เพราะคุณเลือกให้เอง</li>
        </List>
      </Topic>

      <Topic title="ใครเห็นข้อมูลได้บ้าง">
        <List>
          <li>คุณ เมื่อเข้าสู่ระบบด้วยบัญชีของคุณ</li>
          <li>ผู้ดูแล MyOT เฉพาะเมื่อจำเป็นต้องดูแลระบบหรือแก้ปัญหา</li>
          <li>
            ผู้ให้บริการระบบ ได้แก่ Supabase (ฐานข้อมูล อยู่ที่สิงคโปร์) Vercel (เว็บไซต์) และ Google (การเข้าสู่ระบบ)
            ข้อมูลจึงอาจถูกเก็บหรือประมวลผลนอกประเทศไทย
          </li>
          <li>หน่วยงานรัฐ เฉพาะเมื่อกฎหมายบังคับ</li>
        </List>
      </Topic>

      <Topic title="ข้อมูลในเครื่องของคุณ">
        <p>
          แอปเก็บสำเนาไว้ในเครื่องเพื่อให้เปิดเร็วและใช้ตอนไม่มีเน็ตได้ เมื่อคุณกดออกจากระบบ
          สำเนาเงินเดือนและบันทึกจะถูกลบจากเครื่อง เหลือแค่การตั้งค่าหน้าจอ เช่น ชุดสีและฉากหน้าหลัก
        </p>
      </Topic>

      <Topic title="เก็บไว้นานแค่ไหน">
        <p>
          เก็บจนกว่าคุณจะลบบัญชี เมื่อลบแล้วข้อมูลในระบบจะหายทันทีและกู้คืนไม่ได้
          แต่อาจค้างในข้อมูลสำรองหรือบันทึกระบบของผู้ให้บริการอีกระยะหนึ่ง
        </p>
        <p>คำตอบแบบสอบถามตอนลบบัญชีจะเก็บไว้โดยไม่ระบุว่าเป็นของใคร</p>
      </Topic>

      <Topic title="สิทธิของคุณ">
        <List>
          <li>ดูและแก้ข้อมูลได้เองในแอป</li>
          <li>ลบบัญชีได้ที่ ฉัน › ลบบัญชี</li>
          <li>ขอสำเนาข้อมูล คัดค้านหรือขอให้ระงับการใช้ และถอนความยินยอมได้ โดยติดต่อเรา เราจะตอบภายใน 30 วัน</li>
          <li>ร้องเรียนต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) ได้</li>
        </List>
      </Topic>

      <Topic title="ผู้ใช้อายุน้อย">
        <p>MyOT ทำมาสำหรับคนทำงานอายุ 15 ปีขึ้นไป ถ้ายังไม่บรรลุนิติภาวะ ควรให้ผู้ปกครองอ่านนโยบายนี้ด้วย</p>
      </Topic>

      <Topic title="ถ้านโยบายเปลี่ยน">
        <p>เราจะแก้วันที่ด้านบน และถ้าเป็นเรื่องสำคัญจะแจ้งในแอปก่อน</p>
      </Topic>

      <Topic title="ติดต่อเรา">
        {CONTACT.name && <p>ผู้ดูแลข้อมูล: {CONTACT.name}</p>}
        <p>
          ถามเรื่องข้อมูลหรือขอใช้สิทธิได้ที่{' '}
          <a href={`mailto:${CONTACT.email}`} className="font-semibold break-all text-brand-700 underline underline-offset-2">
            {CONTACT.email}
          </a>
        </p>
      </Topic>
    </main>
  )
}

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 px-1">
      <h2 className="text-lg leading-snug font-bold">{title}</h2>
      <div className="flex flex-col gap-2.5 text-ink-2">{children}</div>
    </section>
  )
}

function List({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-1.5 pl-5 text-ink-2">{children}</ul>
}

function Item({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-semibold text-ink">{name}</dt>
      <dd>{children}</dd>
    </div>
  )
}
