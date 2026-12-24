import { useId, useState, type FormEvent } from 'react'
import ConfirmSheet from '../components/ConfirmSheet'
import { IconChevronLeft, IconChevronRight, IconUser } from '../components/icons'
import LoadError from '../components/LoadError'
import { PageSkeleton } from '../components/Skeleton'
import { Card, ChoiceButtons, PrimaryButton, Spinner } from '../components/ui'
import { NetworkError } from '../data/errors'
import { useDataActions, useMembershipQuery, useProfileQuery, useRankingQuery } from '../data/queries'
import { formatDayMonth, formatMonthYear, makeISO, todayISO } from '../domain/dates'
import { currentPeriod, myStanding, RANK_HOURS_PER_DAY, shiftPeriod, type Membership, type RankPeriod, type RankRow } from '../domain/leaderboard'
import { titleFor, titleOf } from '../domain/level'
import { splitHours } from '../domain/pay'
import { cleanName, NAME_MAX } from '../domain/person'
import AvatarView from '../features/avatar/AvatarView'
import LevelTabs from '../features/level/LevelTabs'
import { useOnline } from '../lib/useOnline'
import { usePlace } from '../lib/usePlace'

const num = (n: number) => n.toLocaleString('en-US')
const saveError = (err: unknown) => (err instanceof NetworkError ? 'ต้องต่อเน็ตก่อน ลองใหม่อีกครั้ง' : 'ทำไม่สำเร็จ ลองใหม่อีกครั้ง')

/** อันดับรายเดือน/รายปี · ไม่เข้าร่วม = ไม่เห็นใคร และไม่มีใครเห็นเรา */
export default function RankPage() {
  const { data: member, error } = useMembershipQuery()
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-[18px] pt-[18px] pb-[max(2rem,env(safe-area-inset-bottom))] pad:max-w-xl pad:pt-10">
      <LevelTabs />
      {member ? <Ranking member={member} /> : member === null ? <Join /> : error ? <NoData /> : <PageSkeleton cards={[110, 420]} />}
    </main>
  )
}

/** โหลดไม่ได้และไม่เคยมีของเดิม: แยกว่าไม่มีเน็ตหรือระบบมีปัญหา */
function NoData() {
  const online = useOnline()
  if (online) return <LoadError />
  return (
    <Card className="rounded-[24px] px-5 py-8 text-center">
      <p className="text-lg font-bold">ดูอันดับต้องต่อเน็ต</p>
      <p className="mt-1 text-[15px] text-ink-muted">ส่วนการลงบันทึกใช้ได้ตามปกติ</p>
    </Card>
  )
}

function Join() {
  const profile = useProfileQuery().data
  return (
    <>
      <header>
        <h1 className="text-[26px] leading-snug font-bold">เดือนนี้ใครเหนื่อยสุด</h1>
        <p className="mt-1.5 text-ink-muted">เริ่มนับใหม่ทุกวันที่ 1 ถ้าไม่เข้าร่วม ไม่มีใครเห็นคุณในรายชื่อ</p>
      </header>
      <Card className="flex flex-col gap-3 rounded-[24px] px-[18px] py-4">
        <div>
          <h2 className="font-semibold">คนที่เข้าร่วมเห็น</h2>
          <p className="text-ink-muted">ชื่อที่ตั้งด้านล่าง ตัวละครหรือตัวอักษร Level แต้ม และชั่วโมง OT รวม ตั้งแต่เดือนนี้</p>
        </div>
        <div className="border-t border-divider pt-3">
          <h2 className="font-semibold">ไม่มีใครเห็น</h2>
          <p className="text-ink-muted">เงินเดือน ยอดเงิน วันลา หมายเหตุ บันทึกรายวัน และรูปถ่าย</p>
        </div>
      </Card>
      {profile && <NameForm initial={profile.displayName ?? ''} submitLabel="เข้าร่วมอันดับ" hint="ใช้ชื่อเล่นหรือชื่ออื่นก็ได้ ถ้าไม่อยากให้คนในที่ทำงานรู้ว่าเป็นคุณ" />}
      <p className="text-center text-[15px] text-ink-muted">ออกได้ทุกเมื่อ แล้วชื่อจะหายจากอันดับ</p>
    </>
  )
}

function NameForm({ initial, submitLabel, hint, onDone }: { initial: string; submitLabel: string; hint: string; onDone?: () => void }) {
  const id = useId()
  const { joinLeaderboard } = useDataActions()
  const [name, setName] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const clean = cleanName(name)
    if (!clean) return setError(`ใส่ชื่อ 1–${NAME_MAX} ตัวอักษร`)
    setBusy(true)
    setError(null)
    try {
      await joinLeaderboard(clean)
      onDone?.()
    } catch (err) {
      setError(saveError(err))
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="font-semibold">
          ชื่อที่แสดงในอันดับ
        </label>
        <input
          id={id}
          value={name}
          maxLength={NAME_MAX}
          autoComplete="off"
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          aria-invalid={!!error}
          aria-describedby={`${id}-hint`}
          className={`h-14 rounded-2xl border-[1.5px] bg-card px-4 text-lg font-medium outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-600/30 ${error ? 'border-danger' : 'border-icon'}`}
        />
        <p id={`${id}-hint`} role={error ? 'alert' : undefined} className={`text-[15px] ${error ? 'text-danger' : 'text-ink-muted'}`}>
          {error ?? hint}
        </p>
      </div>
      <PrimaryButton type="submit" disabled={busy} aria-busy={busy}>
        {busy && <Spinner />}
        {busy ? 'กำลังบันทึก…' : submitLabel}
      </PrimaryButton>
      {onDone && (
        <button type="button" onClick={onDone} disabled={busy} className="btn-option h-[50px] rounded-[14px] font-semibold">
          ยกเลิก
        </button>
      )}
    </form>
  )
}

function Ranking({ member }: { member: Membership }) {
  const today = todayISO()
  const online = useOnline()
  const { leaveLeaderboard } = useDataActions()
  const [period, setPeriod] = useState<RankPeriod>(() => currentPeriod('month', today))
  const [renaming, setRenaming] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const { data, error } = useRankingQuery(period)
  const prev = shiftPeriod(period, -1, member.joinedOn, today)
  const next = shiftPeriod(period, 1, member.joinedOn, today)
  const monthly = period.month !== null
  const ended = next !== null
  const navBtn = 'btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-full'
  const restart = formatDayMonth(makeISO(period.year, (period.month ?? 12) + 1, 1))

  return (
    <>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl leading-snug font-bold">{monthly ? formatMonthYear(period.year, period.month!) : `ปี ${period.year + 543}`}</h1>
          <p className="min-h-[1.5em] text-[15px] text-ink-muted">
            {data && `${num(data.players)} คน · `}
            {ended ? 'จบแล้ว' : monthly ? `เริ่มใหม่ ${restart}` : 'จบ 31 ธ.ค.'}
          </p>
        </div>
        <button type="button" aria-label={monthly ? 'เดือนก่อน' : 'ปีก่อน'} disabled={!prev} onClick={() => prev && setPeriod(prev)} className={navBtn}>
          <IconChevronLeft />
        </button>
        <button type="button" aria-label={monthly ? 'เดือนถัดไป' : 'ปีถัดไป'} disabled={!next} onClick={() => next && setPeriod(next)} className={navBtn}>
          <IconChevronRight />
        </button>
      </div>
      <div className="flex">
        <ChoiceButtons<'month' | 'year'>
          label="ช่วงเวลา"
          value={monthly ? 'month' : 'year'}
          onChange={(v) => setPeriod(currentPeriod(v, today))}
          options={[
            { value: 'month', label: 'รายเดือน' },
            { value: 'year', label: 'รายปี' },
          ]}
        />
      </div>

      {data ? (
        <>
          {!online && <p role="status" className="rounded-2xl bg-brand-50 px-4 py-3 text-[15px]">ออฟไลน์ · อันดับนี้อาจยังไม่ล่าสุด</p>}
          {data.rows.length === 0 ? (
            <Card className="rounded-[24px] px-5 py-8 text-center">
              <p className="text-lg font-bold">ยังไม่มีใครขึ้นอันดับ</p>
              <p className="mt-1 text-[15px] text-ink-muted">ลงวันทำงานวันแรก แล้วขึ้นที่ 1 เลย</p>
            </Card>
          ) : (
            <>
              <Top row={data.rows[0]} monthly={monthly} />
              {data.rows.length > 1 && (
                <Card className="rounded-[24px] p-1.5">
                  <ol>
                    {data.rows.slice(1).map((r, i) => (
                      <Row key={i} row={r} gap={r.place > data.rows[i].place + 1 && i === data.rows.length - 2 && data.rows.length > 50} />
                    ))}
                  </ol>
                </Card>
              )}
              <p className="font-semibold">{myStanding(data, ended)}</p>
            </>
          )}
        </>
      ) : error ? (
        <NoData />
      ) : (
        <PageSkeleton cards={[100, 380]} />
      )}

      <p className="text-[15px] leading-relaxed text-ink-muted">
        วันทำงาน 10 แต้ม · เช็กอินวันละ 5 แต้ม · OT ชม. ละ 2 แต้ม นับไม่เกินวันละ {RANK_HOURS_PER_DAY} ชม.
        <br />
        เห็นกันแค่ผลรวม ไม่มีเงินเดือนหรือวันลา
      </p>

      {renaming ? (
        <Card className="rounded-[24px] px-[18px] py-4">
          <NameForm initial={member.displayName} submitLabel="บันทึกชื่อ" hint="เปลี่ยนแล้วคนอื่นเห็นชื่อใหม่ทันที" onDone={() => setRenaming(false)} />
        </Card>
      ) : (
        <div className="flex gap-2.5">
          <button type="button" onClick={() => setRenaming(true)} className="btn-tap h-[46px] flex-1 rounded-[14px]">
            เปลี่ยนชื่อที่แสดง
          </button>
          <button type="button" onClick={() => setLeaving(true)} className="btn-tap h-[46px] flex-1 rounded-[14px]">
            ออกจากอันดับ
          </button>
        </div>
      )}
      {leaving && (
        <ConfirmSheet
          icon={<IconUser size={24} />}
          title="ออกจากอันดับไหม"
          confirmLabel="ออกจากอันดับ"
          busyLabel="กำลังออก…"
          cancelLabel="อยู่ต่อ"
          errorText="ออกไม่สำเร็จ ต้องต่อเน็ตก่อน ลองใหม่อีกครั้ง"
          onConfirm={leaveLeaderboard}
          onClose={() => setLeaving(false)}
        >
          <p className="text-ink-2">ชื่อของคุณจะหายจากอันดับทันที บันทึกและ Level ยังอยู่ครบ ถ้ากลับมาใหม่ จะแสดงตั้งแต่เดือนที่กลับเข้าร่วม</p>
        </ConfirmSheet>
      )}
    </>
  )
}

/** 14.5 → "14:30 ชม." (ที่แคบ) */
const shortHours = (v: number) => {
  const { h, m } = splitHours(v)
  return `${num(h)}${m ? `:${String(m).padStart(2, '0')}` : ''} ชม.`
}

const nameOf = (r: RankRow) => (r.isMe ? `${r.name} (คุณ)` : r.name)

function Score({ row, big }: { row: RankRow; big?: boolean }) {
  return (
    <span className="shrink-0 text-right tabular-nums">
      <b className={`block leading-snug ${big ? 'text-[26px]' : 'text-[17px]'}`}>
        {num(row.points)}
        <span className="text-sm font-normal"> แต้ม</span>
      </b>
      <span className={`block text-sm leading-snug ${big ? '' : 'text-ink-muted'}`}>OT {shortHours(row.otHours)}</span>
    </span>
  )
}

function Top({ row, monthly }: { row: RankRow; monthly: boolean }) {
  const [place] = usePlace()
  return (
    <section aria-label="อันดับ 1" className="flex items-center gap-3.5 rounded-[24px] bg-brand-600 px-[18px] py-4 text-white">
      <span className="shrink-0 rounded-full border-4 border-act">
        <AvatarView avatar={row.avatar} name={row.name} size={56} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px]">เหนื่อยสุด{monthly ? 'ประจำเดือน' : 'ประจำปี'}</p>
        <h2 className="text-[22px] leading-snug font-bold break-words">{nameOf(row)}</h2>
        <p className="text-sm">
          Lv.{row.level} {titleFor(titleOf(row.level), place)}
        </p>
      </div>
      <Score row={row} big />
    </section>
  )
}

function Row({ row, gap }: { row: RankRow; gap: boolean }) {
  const [place] = usePlace()
  return (
    <li className={gap ? 'mt-1.5 border-t border-dashed border-icon pt-1.5' : ''} aria-current={row.isMe || undefined}>
      <div className={`flex min-h-[62px] items-center gap-3 rounded-[18px] px-3 py-1.5 ${row.isMe ? 'bg-brand-50' : ''}`}>
        <b className="min-w-5 shrink-0 text-center tabular-nums">
          <span className="sr-only">อันดับ </span>
          {row.place}
        </b>
        <AvatarView avatar={row.avatar} name={row.name} size={42} />
        <div className="min-w-0 flex-1">
          <p className={`leading-snug break-words ${row.isMe ? 'font-bold' : 'font-medium'}`}>{nameOf(row)}</p>
          <p className="text-sm leading-snug text-ink-muted">
            Lv.{row.level} {titleFor(titleOf(row.level), place)}
          </p>
        </div>
        <Score row={row} />
      </div>
    </li>
  )
}
