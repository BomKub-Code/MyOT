import { useId, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { IconChevronLeft } from '../components/icons'
import { Card, Spinner } from '../components/ui'
import { NetworkError } from '../data/errors'
import { useRepo } from '../data/useRepo'

/** เหตุผลที่ลบบัญชี (เก็บเป็นรหัส ภาษาไทยไว้แสดง) */
const REASONS = [
  { id: 'not_using', label: 'ไม่ได้ใช้แล้ว / เปลี่ยนงาน' },
  { id: 'numbers_wrong', label: 'ตัวเลขไม่ตรงกับสลิปเงินเดือน' },
  { id: 'hard_to_use', label: 'ใช้ยาก หรือบันทึกเสียเวลา' },
  { id: 'missing_feature', label: 'ไม่มีฟีเจอร์ที่ต้องการ' },
  { id: 'privacy', label: 'กังวลเรื่องความเป็นส่วนตัว' },
  { id: 'other_app', label: 'ไปใช้แอปหรือวิธีอื่นแทน' },
  { id: 'other', label: 'อื่น ๆ' },
] as const
const NOTE_MAX = 500

/** ตั้งค่า › ลบบัญชี: บอกให้ชัดว่าลบอะไร แบบสอบถาม (ไม่บังคับ) แล้วยืนยันก่อนลบถาวร */
export default function DeleteAccountPage() {
  const ids = useId()
  const repo = useRepo()
  const navigate = useNavigate()
  const { user, forgetAccount } = useAuth()
  const isGuest = user?.isGuest ?? false
  const [reasons, setReasons] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [understood, setUnderstood] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggle = (id: string) => setReasons((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!understood || deleting) return
    setDeleting(true)
    setError(null)
    try {
      await repo.deleteAccount({ reasons, note: note.trim().slice(0, NOTE_MAX) })
      await forgetAccount() // ไม่มีบัญชีแล้ว → หน้าเข้าสู่ระบบเปิดเอง
      navigate('/home', { replace: true }) // ถ้าสมัครใหม่ จะไม่กลับมาที่หน้าลบบัญชี
    } catch (err) {
      setError(err instanceof NetworkError ? 'ต้องต่อเน็ตก่อนจึงจะลบบัญชีได้' : 'ลบบัญชีไม่สำเร็จ ลองใหม่อีกครั้ง')
      setDeleting(false)
    }
  }

  return (
    <main className="mx-auto flex max-w-md pad:max-w-xl pad:pt-10 flex-col gap-4 px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header className="flex flex-col gap-1 px-1">
        <Link to="/settings" className="btn-tap mb-2 flex min-h-11 items-center gap-1 self-start rounded-full pr-4 pl-2.5">
          <IconChevronLeft />
          ตั้งค่า
        </Link>
        <h1 className="text-[26px] leading-snug font-bold">ลบบัญชี</h1>
      </header>

      <div className="flex flex-col gap-2 rounded-[20px] border border-danger-line bg-danger-tint px-4 py-4">
        <p className="font-semibold text-danger">ลบแล้วกู้คืนไม่ได้</p>
        <p className="text-[15px] leading-relaxed text-ink-2">
          {isGuest ? 'ข้อมูลทดลองทั้งหมดในเครื่องนี้จะถูกลบ:' : 'ข้อมูลทั้งหมดของบัญชีนี้จะถูกลบทันที:'}
        </p>
        <ul className="flex list-disc flex-col gap-0.5 pl-5 text-[15px] text-ink-2">
          {!isGuest && <li>บัญชีและการเข้าสู่ระบบด้วย Google</li>}
          <li>ชื่อ อายุ และรูปโปรไฟล์</li>
          <li>เงินเดือน รายได้อื่น และประวัติเงินเดือน</li>
          <li>บันทึกโอทีทุกวัน และวันที่เข้าแอป</li>
        </ul>
        {!isGuest && (
          <p className="text-[13px] text-ink-muted">ถ้าอยากใช้อีก สมัครใหม่ด้วย Google ได้ แต่จะเริ่มจากศูนย์</p>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {!isGuest && (
          <Card className="flex flex-col gap-1 px-4 py-4">
            <fieldset className="flex flex-col">
              <legend className="mb-1 font-semibold">
                ทำไมถึงลบบัญชี{' '}
                <span className="text-sm font-normal text-ink-muted">(ไม่บังคับ เลือกได้หลายข้อ)</span>
              </legend>
              {REASONS.map((r) => (
                <label key={r.id} className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-divider last:border-b-0">
                  <input
                    type="checkbox"
                    checked={reasons.includes(r.id)}
                    onChange={() => toggle(r.id)}
                    className="size-5 shrink-0 accent-sage-600"
                  />
                  <span className="text-[15px]">{r.label}</span>
                </label>
              ))}
            </fieldset>
            <label htmlFor={`${ids}-note`} className="mt-3 text-[15px] font-semibold">
              อยากบอกอะไรเพิ่มไหม <span className="text-sm font-normal text-ink-muted">(ไม่บังคับ)</span>
            </label>
            <textarea
              id={`${ids}-note`}
              rows={3}
              maxLength={NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น อยากให้มีฟีเจอร์…"
              className="mt-1 resize-none rounded-[14px] border border-field-line bg-card px-4 py-3 text-[15px] outline-none placeholder:text-placeholder focus:border-sage-600"
            />
            <p className="mt-1 text-[13px] text-ink-muted">คำตอบไม่ผูกกับบัญชีของคุณ ใช้ปรับปรุงแอปเท่านั้น</p>
          </Card>
        )}

        <label className="flex cursor-pointer items-start gap-3 px-1">
          <input
            type="checkbox"
            checked={understood}
            onChange={(e) => setUnderstood(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-danger"
          />
          <span className="text-[15px] leading-relaxed">เข้าใจแล้วว่าข้อมูลทั้งหมดจะถูกลบถาวรและกู้คืนไม่ได้</span>
        </label>

        {error && (
          <p role="alert" className="rounded-2xl border border-danger-line bg-danger-tint px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="submit"
            disabled={!understood || deleting}
            aria-busy={deleting}
            className="flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-danger text-lg font-semibold text-white disabled:not-aria-busy:bg-fill disabled:not-aria-busy:text-icon"
          >
            {deleting && <Spinner />}
            {deleting ? 'กำลังลบ…' : 'ลบบัญชีถาวร'}
          </button>
          <Link to="/settings" className="btn-tap flex h-13 items-center justify-center rounded-2xl">
            ยกเลิก
          </Link>
        </div>
      </form>
    </main>
  )
}
