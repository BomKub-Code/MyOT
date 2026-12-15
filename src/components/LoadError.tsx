/** โหลดข้อมูลไม่สำเร็จ: บอกตรง ๆ แทนที่จะค้างเป็นโครงสีเทาเหมือนยังโหลดอยู่ */
export default function LoadError() {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-[24px] border border-line bg-card px-5 py-8 text-center">
      <p className="text-lg font-bold">โหลดข้อมูลไม่สำเร็จ</p>
      <p className="text-[15px] text-ink-muted">อาจเป็นที่เน็ตหรือระบบของเรา ลองใหม่อีกครั้ง</p>
      <button type="button" onClick={() => window.location.reload()} className="btn-tap h-[50px] rounded-[14px] px-6">
        ลองใหม่
      </button>
    </div>
  )
}
