import { Link } from 'react-router'
import { IconPlus } from '../../components/icons'
import { Card } from '../../components/ui'
import { useEntriesQuery, useVisitsQuery } from '../../data/queries'
import { addDays, formatThaiDate, parts, WEEKDAYS_SHORT, type ISODate } from '../../domain/dates'
import { recentDays } from '../../domain/home'
import type { Profile } from '../../domain/types'
import { visitStats } from '../../domain/visits'

const BOX = 'flex h-11 w-full max-w-11 items-center justify-center rounded-xl'

/** 7 วันก่อนหน้า (แตะ + เพื่อลงวันที่ค้าง) และสถิติการเข้าแอป */
export default function RecentCard({ profile, today }: { profile: Profile; today: ISODate }) {
  const entries = useEntriesQuery({ start: addDays(today, -7), end: addDays(today, -1) }).data
  const visits = useVisitsQuery(today).data
  const stats = visits ? visitStats(visits, today) : null
  // ผู้ใช้ใหม่ยังไม่มีวันก่อนหน้าให้ดู
  const showDays = !profile.startedOn || profile.startedOn < today || (entries?.length ?? 0) > 0
  if (!showDays && !stats) return null

  const days = recentDays(profile, entries ?? [], today)
  const left = days.filter((d) => d.kind === 'todo').length

  return (
    <Card className="flex flex-col gap-3.5 rounded-[20px] px-[18px] py-4">
      {showDays && (
        <>
          <div>
            <h2 className="text-[17px] font-semibold">7 วันก่อนหน้า</h2>
            <p className="text-[15px] text-ink-2">
              {!entries ? 'กำลังโหลด…' : left > 0 ? `ยังไม่ได้ลง ${left} วัน แตะ + เพื่อลงย้อนหลัง` : 'ลงครบแล้ว'}
            </p>
          </div>
          <ul className="grid grid-cols-7 gap-0.5" aria-busy={!entries}>
            {days.map(({ date, kind }) => (
              <li key={date} className="flex flex-col items-center gap-1 text-[13px] text-ink-soft">
                {!entries ? (
                  <span aria-hidden="true" className={`${BOX} animate-pulse bg-fill`} />
                ) : kind === 'todo' ? (
                  <Link to={`/record/${date}`} aria-label={`${formatThaiDate(date)} ยังไม่ได้ลง แตะเพื่อลง`} className={`btn-tap ${BOX}`}>
                    <IconPlus />
                  </Link>
                ) : kind === 'leave' ? (
                  <span role="img" aria-label={`${formatThaiDate(date)} ลา`} className={`${BOX} border border-icon bg-chip text-sm font-semibold text-ink-2`}>
                    ลา
                  </span>
                ) : kind === 'done' ? (
                  <span role="img" aria-label={`${formatThaiDate(date)} ลงแล้ว`} className={`${BOX} bg-sage-50 text-sage-700`}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                ) : (
                  <span role="img" aria-label={`${formatThaiDate(date)} ไม่ต้องลง`} className={`${BOX} bg-fill text-ink-muted`}>
                    –
                  </span>
                )}
                <span aria-hidden="true">{WEEKDAYS_SHORT[parts(date).weekday]}</span>
              </li>
            ))}
          </ul>
          <p className="-mt-1 text-[13px] text-ink-muted">✓ ลงแล้ว · + ยังไม่ได้ลง · – ไม่ต้องลง เช่น วันหยุด</p>
        </>
      )}
      {stats && (
        <dl className={`grid grid-cols-2 gap-3 ${showDays ? 'border-t border-divider pt-3' : ''}`}>
          <Stat label="เข้าแอปต่อเนื่อง" days={stats.streak} />
          <Stat label="เข้าแอปเดือนนี้" days={stats.month} />
        </dl>
      )}
    </Card>
  )
}

function Stat({ label, days }: { label: string; days: number }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="text-xl font-bold tabular-nums">{days} วัน</dd>
    </div>
  )
}
