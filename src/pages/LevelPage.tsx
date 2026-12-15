import { Link } from 'react-router'
import { IconChevronLeft } from '../components/icons'
import { Card } from '../components/ui'
import { PageSkeleton } from '../components/Skeleton'
import { DAY_POINTS, OT_HOUR_POINTS, pointsFor, TITLES, type Level } from '../domain/level'
import { MyAvatar } from '../features/avatar/AvatarView'
import LevelRing, { LevelBadge } from '../features/level/LevelRing'
import { useLevel } from '../features/level/useLevel'

const num = (n: number) => n.toLocaleString('en-US')

/** Level ของฉัน: ความคืบหน้า ที่มาของแต้ม และเส้นทางชื่อทั้งหมด */
export default function LevelPage() {
  const level = useLevel()
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] pad:max-w-xl pad:pt-10">
      <Link to="/home" className="btn-tap flex min-h-11 items-center gap-1 self-start rounded-full pr-4 pl-2.5">
        <IconChevronLeft />
        หน้าหลัก
      </Link>
      <h1 className="px-1 text-[26px] leading-snug font-bold">Level ของฉัน</h1>
      {level ? <View level={level} /> : <PageSkeleton cards={[360, 500]} />}
    </main>
  )
}

function View({ level: l }: { level: Level }) {
  return (
    <>
      <Card className="flex flex-col items-center rounded-[20px] px-[18px] pt-6 pb-4">
        <div className="relative pb-2">
          <LevelRing size={168} stroke={12} color={l.color} progress={l.progress}>
            <MyAvatar size={132} />
          </LevelRing>
          <Link to="/settings/avatar" aria-label="เปลี่ยนรูปโปรไฟล์" className="btn-tap absolute -top-1 -right-5 flex size-11 items-center justify-center rounded-full">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16 4.5a2 2 0 0 1 3 3L8 18.5l-4 1 1-4z" />
            </svg>
          </Link>
          <span className="absolute inset-x-0 bottom-0 flex justify-center">
            <LevelBadge level={l.level} color={l.color} className="rounded-full border-4 border-card px-4 text-xl leading-[30px]" />
          </span>
        </div>
        <h2 className="mt-2 text-[28px] leading-snug font-bold">{l.name}</h2>
        <p className="text-ink-2">{l.left === null ? 'Level สูงสุดแล้ว' : `อีก ${num(l.left)} แต้มถึง Lv.${l.level + 1}`}</p>
        <dl className="mt-4 grid w-full grid-cols-3 gap-2 border-t border-divider pt-3.5 text-center">
          <Stat label="แต้มทั้งหมด" value={num(l.points)} />
          <Stat label="วันทำงาน" value={`${num(l.days)} วัน`} />
          <Stat label="โอที" value={`${(Math.round(l.otHours * 10) / 10).toLocaleString('en-US')} ชม.`} />
        </dl>
      </Card>

      <p className="rounded-2xl bg-sage-25 px-4 py-3 text-[15px] leading-relaxed text-ink-3">
        ทำงาน 1 วัน = {DAY_POINTS} แต้ม · โอที 1 ชม. = {OT_HOUR_POINTS} แต้ม
        <br />
        วันลาไม่ได้แต้ม แต่ไม่ถูกหัก
      </p>

      <Card className="rounded-[20px] px-[18px] pt-4 pb-2">
        <h2 className="mb-1.5 text-lg font-bold">เส้นทางของคุณ</h2>
        <ol>
          {TITLES.map((t) => {
            const now = t.name === l.name
            const open = l.level >= t.from
            return (
              <li key={t.from} aria-current={now ? 'step' : undefined} className="flex min-h-14 items-center gap-3 border-t border-divider first:border-t-0">
                <span
                  style={open ? { background: t.color } : undefined}
                  className={`w-[60px] shrink-0 rounded-[10px] text-center text-sm leading-[30px] font-bold ${open ? 'text-white' : 'bg-fill text-ink-soft'}`}
                >
                  Lv.{t.from}
                </span>
                <span className={`flex-1 text-[17px] ${now ? 'font-bold' : ''} ${open ? '' : 'text-ink-soft'}`}>{t.name}</span>
                {now ? (
                  <span className="text-sm font-semibold text-sage-700">ตอนนี้</span>
                ) : open ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="ผ่านแล้ว" className="text-sage-700">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                ) : (
                  <span className="flex items-center gap-1.5 text-sm text-ink-muted tabular-nums">
                    {num(pointsFor(t.from))} แต้ม
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="5" y="11" width="14" height="9" rx="2.5" />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                    </svg>
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      </Card>
    </>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="text-lg leading-snug font-bold tabular-nums">{value}</dd>
    </div>
  )
}
