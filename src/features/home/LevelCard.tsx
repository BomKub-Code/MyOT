import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/useAuth'
import { Card } from '../../components/ui'
import { useEntriesQuery } from '../../data/queries'
import type { ISODate } from '../../domain/dates'
import { DAY_POINTS, levelOf, OT_HOUR_POINTS, titleOf } from '../../domain/level'
import { formatDuration } from '../../domain/pay'

const num = (n: number) => n.toLocaleString('en-US')

/** Level จากวันทำงานและชั่วโมงโอทีทั้งหมดที่ลงไว้ */
export default function LevelCard({ today }: { today: ISODate }) {
  const uid = useAuth().user?.id ?? 'anonymous'
  // ช่วงเดียวกับที่ไกด์ครั้งแรกใช้ จึงไม่ต้องโหลดซ้ำ
  const entries = useEntriesQuery({ start: '2000-01-01', end: today }).data
  if (!entries) return null
  return <LevelView key={uid} uid={uid} level={levelOf(entries)} />
}

function LevelView({ uid, level: l }: { uid: string; level: ReturnType<typeof levelOf> }) {
  // ระดับที่ผู้ใช้เห็นแล้ว: เปิดครั้งแรกจำไว้เงียบ ๆ ครั้งต่อไปที่สูงขึ้นค่อยแสดงความยินดี
  const key = `myot:level:${uid}`
  const [seen, setSeen] = useState(() => {
    const saved = Number(localStorage.getItem(key))
    if (saved > 0) return saved
    localStorage.setItem(key, String(l.level))
    return l.level
  })
  const up = l.level > seen
  const newTitle = up && titleOf(seen) !== l.name
  // เลื่อน Level ธรรมดาเกิดบ่อย แจ้งรอบเดียวพอ · ได้ชื่อใหม่ค้างไว้จนกว่าจะกดปิด
  useEffect(() => {
    if (up && !newTitle) localStorage.setItem(key, String(l.level))
  }, [up, newTitle, key, l.level])
  const dismiss = () => {
    localStorage.setItem(key, String(l.level))
    setSeen(l.level)
  }

  return (
    <Card className="flex flex-col gap-3 rounded-[20px] px-[18px] py-4">
      {up && !newTitle && (
        <p role="status" className="animate-rise-in font-semibold text-sage-700">
          เลื่อนเป็น Lv.{l.level} แล้ว
        </p>
      )}
      {newTitle && (
        <div role="status" className="animate-rise-in flex items-center gap-3 rounded-2xl bg-sage-25 py-2 pr-2 pl-4">
          <p className="flex-1 font-semibold text-sage-700">ได้ชื่อใหม่ “{l.name}” แล้ว</p>
          <button type="button" onClick={dismiss} className="btn-tap h-11 shrink-0 rounded-xl px-4">
            ปิด
          </button>
        </div>
      )}
      <div className="flex items-center gap-3">
        <span className="flex h-11 min-w-14 items-center justify-center rounded-xl bg-sage-600 px-2 font-bold text-white">Lv.{l.level}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg leading-snug font-bold">{l.name}</h2>
            <span className="shrink-0 text-[15px] text-ink-soft tabular-nums">{num(l.points)} แต้ม</span>
          </div>
          <p className="text-[15px] text-ink-2">
            {l.left !== null ? `อีก ${num(l.left)} แต้มถึง Lv.${l.level + 1}` : 'Level สูงสุดแล้ว'}
          </p>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label={l.left !== null ? `ความคืบหน้าถึง Level ${l.level + 1}` : 'Level สูงสุด'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.floor(l.progress * 100)}
        className="h-3 overflow-hidden rounded-full bg-fill"
      >
        <div style={{ width: `${l.progress * 100}%` }} className="h-full rounded-full bg-sage-600 transition-[width] duration-500 ease-out" />
      </div>
      <p className="text-[13px] leading-relaxed text-ink-muted">
        {l.nextTitle && (
          <>
            ชื่อถัดไป “{l.nextTitle.name}” ที่ Lv.{l.nextTitle.from}
            <br />
          </>
        )}
        ลงไว้ {num(l.days)} วันทำงาน · โอที {formatDuration(l.otHours)}
        <br />
        ทำงาน 1 วัน = {DAY_POINTS} แต้ม · โอที 1 ชม. = {OT_HOUR_POINTS} แต้ม
      </p>
    </Card>
  )
}
