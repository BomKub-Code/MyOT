import ConfirmSheet from '../../components/ConfirmSheet'

type Props = { isGuest: boolean; unsent: number; onSignOut: () => Promise<void>; onClose: () => void }

/** ยืนยันออกจากระบบ · มีรายการค้างส่งต้องเตือนก่อน เพราะสำเนาในเครื่องจะถูกลบ */
export default function SignOutSheet({ isGuest, unsent, onSignOut, onClose }: Props) {
  return (
    <ConfirmSheet
      icon={
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
          <path d="M10 16l-4-4 4-4" />
          <path d="M6 12h10" />
        </svg>
      }
      title={isGuest ? 'ออกจากโหมดทดลองไหม' : 'ออกจากระบบไหม'}
      confirmLabel="ออกจากระบบ"
      busyLabel="กำลังออก…"
      cancelLabel="อยู่ต่อ"
      errorText="ออกจากระบบไม่สำเร็จ ตรวจสอบเน็ตแล้วลองใหม่"
      onConfirm={onSignOut}
      onClose={onClose}
    >
      {unsent > 0 && (
        <p className="font-medium text-danger">
          มี {unsent} รายการที่ยังไม่ได้ส่งขึ้นระบบ ถ้าออกตอนนี้จะหายไป ให้ต่อเน็ตแล้วรอส่งให้เสร็จก่อน
        </p>
      )}
      <p className="text-[15px] leading-relaxed text-ink-2">
        {isGuest
          ? 'ข้อมูลทดลองยังเก็บอยู่ในเครื่องนี้'
          : 'สำเนาข้อมูลในเครื่องนี้จะถูกลบ ข้อมูลที่ส่งขึ้นระบบแล้วยังอยู่ครบ เข้าสู่ระบบใหม่ก็เห็นเหมือนเดิม'}
      </p>
    </ConfirmSheet>
  )
}
