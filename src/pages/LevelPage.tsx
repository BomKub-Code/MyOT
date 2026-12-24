import { Link } from 'react-router'
import LoadError from '../components/LoadError'
import { PageSkeleton } from '../components/Skeleton'
import { Card } from '../components/ui'
import { RANK_HOURS_PER_DAY } from '../domain/leaderboard'
import { formatDuration } from '../domain/pay'
import { CHECKIN_POINTS, DAY_POINTS, OT_HOUR_POINTS, pointsFor, titleFor, TITLES, type Level } from '../domain/level'
import { MyAvatar } from '../features/avatar/AvatarView'
import LevelTabs from '../features/level/LevelTabs'
import LevelRing from '../features/level/LevelRing'
import { useLevelQuery } from '../features/level/useLevel'
import { usePlace } from '../lib/usePlace'

const num = (n: number) => n.toLocaleString('en-US')

/** Level ของฉัน: ความคืบหน้า ที่มาของแต้ม และเส้นทางฉายาทั้งหมด */
export default function LevelPage() {
  const { level, error } = useLevelQuery()
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-[18px] pt-[18px] pb-[max(2rem,env(safe-area-inset-bottom))] pad:max-w-xl pad:pt-10">
      <h1 className="sr-only">Level ของฉัน</h1>
      <LevelTabs />
      {level ? <View level={level} /> : error ? <LoadError /> : <PageSkeleton cards={[360, 500]} />}
    </main>
  )
}

function View({ level: l }: { level: Level }) {
  const [place] = usePlace()
  return (
    <>
      <div className="flex flex-col items-center text-center">
        <LevelRing size={148} stroke={11} progress={l.progress}>
          <MyAvatar size={122} />
        </LevelRing>
        <h2 className="mt-3 text-[28px] leading-snug font-bold">{titleFor(l.name, place)}</h2>
        <p className="text-ink-muted">“{l.caption}”</p>
        <p className="mt-2 rounded-full bg-brand-600 px-4 py-1 text-base font-semibold text-white">
          Lv.{l.level} · {l.left === null ? 'Level สูงสุดแล้ว' : `อีก ${num(l.left)} แต้มถึง Lv.${l.level + 1}`}
        </p>
        <div className="mt-3.5 flex gap-2.5">
          <Link to="/settings/avatar" className="btn-tap flex h-[46px] items-center rounded-[14px] px-4 text-base">
            เปลี่ยนรูป
          </Link>
          <Link to="/level/share" className="btn-tap flex h-[46px] items-center rounded-[14px] px-4 text-base">
            แชร์ฉายา
          </Link>
        </div>
      </div>

      <dl className="grid grid-cols-3 text-center tabular-nums">
        <Stat label="แต้ม" value={num(l.points)} />
        <Stat label="วันทำงาน" value={num(l.days)} />
        <Stat label="OT" value={formatDuration(l.otHours)} />
      </dl>

      <Card className="rounded-[24px] px-[18px] py-1">
        <h2 className="sr-only">เส้นทางฉายา</h2>
        <ol>
          {TITLES.map((t) => {
            const now = t.name === l.name
            return (
              <li key={t.from} aria-current={now ? 'step' : undefined} className="flex min-h-16 items-center gap-3 border-t border-divider first:border-t-0">
                <span className="w-[52px] shrink-0 text-[15px] font-semibold text-ink-muted">Lv.{t.from}</span>
                <span className="min-w-0 flex-1 py-1.5">
                  <span className={`block text-[17px] leading-snug ${now ? 'font-bold' : 'font-medium'}`}>{titleFor(t.name, place)}</span>
                  <span className="block text-sm text-ink-muted">{t.caption}</span>
                </span>
                <span className={`shrink-0 text-sm tabular-nums ${now ? 'font-semibold' : 'text-ink-muted'}`}>
                  {now ? 'ตอนนี้' : l.level >= t.from ? 'ผ่านแล้ว' : `${num(pointsFor(t.from))} แต้ม`}
                </span>
              </li>
            )
          })}
        </ol>
      </Card>
      <Card className="rounded-[24px] px-[18px] py-1">
        <h2 className="pt-3 text-lg font-bold">ได้แต้มยังไง</h2>
        <dl className="tabular-nums">
          <Source name="เช็กอินวันนี้" hint="ตอบว่าวันนี้เป็นยังไง มีหรือไม่มี OT ได้เท่ากัน" points={`+${CHECKIN_POINTS}`} />
          <Source name="วันทำงานที่บันทึก" hint="วันละครั้ง" points={`+${DAY_POINTS}`} />
          <Source name="ชั่วโมง OT" hint={`อันดับนับไม่เกินวันละ ${RANK_HOURS_PER_DAY} ชม.`} points={`+${OT_HOUR_POINTS} / ชม.`} />
        </dl>
      </Card>
      <Card className="rounded-[24px] px-[18px] py-4">
        <h2 className="mb-1.5 font-bold">แต้มเช็กอิน</h2>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] leading-relaxed text-ink-2">
          <li>ได้เฉพาะบันทึกของวันนี้ วันละครั้ง</li>
          <li>ลงย้อนหลังหรือล่วงหน้าไม่ได้แต้มนี้</li>
          <li>แก้หรือลบบันทึกได้ แต้มคงอยู่และไม่ได้ซ้ำ</li>
          <li>ไม่มีเน็ต: ส่งได้ช้าสุดถึงพรุ่งนี้</li>
        </ul>
      </Card>
    </>
  )
}

function Source({ name, hint, points }: { name: string; hint: string; points: string }) {
  return (
    <div className="flex min-h-16 items-center gap-3 border-t border-divider py-1.5 first:border-t-0">
      <dt className="min-w-0 flex-1">
        <span className="block font-semibold">{name}</span>
        <span className="block text-[13px] text-ink-muted">{hint}</span>
      </dt>
      <dd className="shrink-0 font-bold">{points}</dd>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="text-[22px] leading-snug font-bold">{value}</dd>
    </div>
  )
}
