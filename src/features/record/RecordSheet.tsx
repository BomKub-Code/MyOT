import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { IconChevronLeft, IconChevronRight, IconClose, IconMinus, IconPlus } from '../../components/icons'
import LoadError from '../../components/LoadError'
import Sheet from '../../components/Sheet'
import { Bone } from '../../components/Skeleton'
import { PrimaryButton, Spinner } from '../../components/ui'
import { useDataActions, useEntryQuery, useIncomeItemsQuery, useProfileQuery } from '../../data/queries'
import {
  BASE_MAX, dayParts, dayText, dayTotal, draftOf, emptyDraft, entryFrom, kindOf, rateChoices, type HoursDraft, type RecordKind,
} from '../../domain/dayRecord'
import { daysText } from '../../domain/calendar'
import { formatDayMonth, formatThaiDate, todayISO, type ISODate } from '../../domain/dates'
import { defaultStatusFor, formatAmount, formatDuration, fromMinutes, splitHours, toMinutes } from '../../domain/pay'
import { RATE_INFO, type RateKey } from '../../domain/rates'
import { hasWage, salaryForDate } from '../../domain/salary'
import type { IncomeItem, OtEntry, Profile } from '../../domain/types'
import { MASK, useHideAmounts } from '../../lib/useHideAmounts'
import DeleteEntrySheet from './DeleteEntrySheet'
import HoursTyping from './HoursTyping'

type Props = {
  date: ISODate
  step?: 'ot' | 'holiday'
  onSave: (e: OtEntry) => Promise<void>
  many?: { dates: ISODate[]; save: (kind: RecordKind, draft: HoursDraft) => Promise<void> } // ลงหลายวันแบบเดียวกัน
  onNotice: (text: string) => void
  onClose: () => void
}

/** แผ่นลงบันทึก 2 ขั้น: วันนั้นเป็นยังไง → กี่ชั่วโมง */
export default function RecordSheet(props: Props) {
  const profileQ = useProfileQuery()
  const itemsQ = useIncomeItemsQuery()
  const entryQ = useEntryQuery(props.date)
  const [profile, items, entry] = [profileQ.data, itemsQ.data, entryQ.data]
  return (
    <Sheet label={`ลงบันทึก ${props.many ? `${props.many.dates.length} วัน` : formatThaiDate(props.date)}`} onClose={props.onClose}>
      {(close) =>
        profile && items && entry !== undefined ? (
          <Body {...props} profile={profile} items={items} entry={props.many ? null : entry} close={close} />
        ) : profileQ.error || itemsQ.error || entryQ.error ? (
          <>
            <LoadError />
            <button type="button" onClick={() => close()} className="btn-option h-[50px] shrink-0 rounded-[14px] font-semibold">
              ปิด
            </button>
          </>
        ) : (
          <div aria-busy="true" aria-label="กำลังโหลด" className="flex flex-col gap-3">
            <Bone className="h-12 w-48" />
            {[0, 1, 2, 3].map((i) => (
              <Bone key={i} className="h-16 w-full rounded-[18px]" />
            ))}
          </div>
        )
      }
    </Sheet>
  )
}

type BodyProps = Props & { profile: Profile; items: IncomeItem[]; entry: OtEntry | null; close: (after?: () => void) => void }

function Body({ date, step, many, onSave, onNotice, profile, items, entry, close }: BodyProps) {
  const navigate = useNavigate()
  const { deleteEntry } = useDataActions()
  const { hidden } = useHideAmounts()
  const payType = profile.payType ?? 'monthly'
  const daily = payType === 'daily'
  const wage = salaryForDate(profile, date)
  const money = hasWage(profile) // ยังไม่ใส่เงินเดือน = ไม่พูดเรื่องเงินในแผ่นนี้
  const isToday = date === todayISO()
  const dates = many?.dates ?? [date]
  const count = dates.length
  const ahead = dates.every((d) => d > todayISO())
  const dayWord = isToday ? 'วันนี้' : 'วันนั้น'
  const saved = entry && kindOf(entry, payType)

  const [kind, setKind] = useState<'ot' | 'holiday' | null>(step ?? null) // null = ขั้นเลือกแบบวัน
  const [draft, setDraft] = useState<HoursDraft>(() => (entry && saved === step && draftOf(entry, payType)) || emptyDraft(step ?? 'ot', payType))
  const [busy, setBusy] = useState<RecordKind | null>(null)
  const [failed, setFailed] = useState(false)
  const [rateOpen, setRateOpen] = useState(false)
  const [deleting, setDeleting] = useState<OtEntry | null>(null)

  const openDetail = () => close(() => navigate(`/record/${date}`))
  const save = async (k: RecordKind, d = draft) => {
    setBusy(k)
    setFailed(false)
    try {
      if (many) await many.save(k, d)
      else await onSave(entryFrom(date, k, d, entry?.note ?? ''))
      close()
    } catch {
      setFailed(true)
      setBusy(null)
    }
  }
  const pick = (k: RecordKind) => {
    if (k !== 'ot' && k !== 'holiday') return void save(k)
    const before = entry && saved === k ? draftOf(entry, payType) : undefined
    if (before === null) return openDetail() // ลงไว้หลายเรท แผ่นนี้แสดงไม่ครบ
    setDraft(before ?? emptyDraft(k, payType))
    setRateOpen(false)
    setFailed(false)
    setKind(k)
  }

  const leaveHint = hidden ? '' : ` ${formatAmount(daily ? wage : wage / 30)} บาท`
  const options: { value: RecordKind; label: string; hint: string }[] = [
    { value: 'ot', label: 'ไปทำงาน มี OT', hint: 'ใส่ชั่วโมงในขั้นถัดไป' },
    { value: 'work', label: 'ไปทำงาน ไม่มี OT', hint: 'แตะแล้วบันทึกเลย' },
    { value: 'holiday', label: 'ไปทำงานในวันหยุด', hint: 'ใส่ชั่วโมงในขั้นถัดไป' },
    { value: 'off', label: 'หยุด', hint: daily && money ? 'วันนั้นไม่นับค่าแรง' : 'แตะแล้วบันทึกเลย' },
    { value: 'paidLeave', label: 'ลาได้เงิน', hint: !money ? 'เช่น ลาป่วย ลาพักร้อน' : daily ? `เช่น ลาป่วย ได้ค่าแรง${leaveHint}` : 'เช่น ลาป่วย เงินเดือนเท่าเดิม' },
    { value: 'unpaidLeave', label: 'ลาไม่ได้เงิน', hint: !money ? 'วันลาที่บริษัทไม่จ่าย' : daily ? 'วันนั้นไม่นับค่าแรง' : `หักเงินเดือน${leaveHint}` },
  ]
  if (dates.every((d) => defaultStatusFor(d, profile.workWeek) === 'off')) options.unshift(...options.splice(2, 1)) // วันหยุด: ตัวเลือกที่น่าจะใช้ขึ้นก่อน

  const errorNote = failed && (
    <p role="alert" className="rounded-2xl border border-danger-line bg-danger-tint px-4 py-3 text-[15px] text-danger">
      บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง
    </p>
  )
  const round = 'btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-full'

  return (
    <>
      <div className="flex items-center gap-2.5">
        {kind && (
          <button type="button" aria-label="ย้อนกลับ" onClick={() => setKind(null)} className={round}>
            <IconChevronLeft />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[15px] text-ink-muted">
            {many ? daysText(dates) : formatThaiDate(date)}
            {!many && isToday && ' (วันนี้)'}
            {ahead && ' (ล่วงหน้า)'}
          </p>
          <h2 className="text-[23px] max-[360px]:text-xl leading-snug font-bold">
            {many
              ? kind === 'ot' ? 'ทำ OT วันละกี่ชั่วโมง' : kind === 'holiday' ? 'วันหยุด ทำวันละกี่ชั่วโมง' : `ทั้ง ${count} วันเป็นยังไง`
              : kind === 'ot' ? 'ทำ OT กี่ชั่วโมง' : kind === 'holiday' ? 'ทำงานวันหยุดกี่ชั่วโมง' : `${dayWord}เป็นยังไง`}
          </h2>
        </div>
        <button type="button" aria-label="ปิด" onClick={() => close()} className={round}>
          <IconClose />
        </button>
      </div>

      {kind === null ? (
        <>
          {ahead && <p className="rounded-2xl bg-brand-50 px-4 py-2.5 text-[15px]">ถึงวันนั้นแล้วแอปค่อยนับให้ ถ้าแผนเปลี่ยน กลับมาแก้หรือลบได้</p>}
          <div className="flex flex-col gap-2.5">
            {options.map((o) => {
              const now = saved === o.value
              return (
                <button
                  key={o.value}
                  type="button"
                  disabled={busy !== null}
                  aria-busy={busy === o.value}
                  onClick={() => pick(o.value)}
                  className={`flex min-h-16 items-center gap-3 rounded-[18px] border-[1.5px] py-2 pr-3.5 pl-[18px] text-left transition-colors active:bg-brand-50 ${now ? 'border-brand-700 bg-brand-50' : 'border-icon bg-card'}`}
                >
                  <span className="flex-1">
                    <b className="block text-lg leading-snug font-semibold">{o.label}</b>
                    <span className="block text-sm text-ink-muted">{now && entry ? `ลงไว้แล้ว · ${dayText(entry, payType)}` : o.hint}</span>
                  </span>
                  {busy === o.value ? <Spinner /> : <IconChevronRight className="text-ink-muted" />}
                </button>
              )
            })}
          </div>
          {errorNote}
          {!many && <div className="flex gap-2.5">
            <button type="button" onClick={openDetail} className="min-h-11 flex-1 text-[15px] font-semibold underline underline-offset-4">
              หลายเรท หรือใส่หมายเหตุ
            </button>
            {entry && (
              <button type="button" onClick={() => setDeleting(entry)} className="min-h-11 px-3 text-[15px] font-semibold text-danger underline underline-offset-4">
                ลบบันทึก
              </button>
            )}
          </div>}
        </>
      ) : (
        <HoursStep
          kind={kind}
          draft={draft}
          onDraft={setDraft}
          rates={rateChoices(kind, payType)}
          rateOpen={rateOpen}
          onRateOpen={setRateOpen}
        >
          {money && (
            <div className="border-t border-line pt-2.5">
              {many && <p className="text-[15px] font-semibold">แต่ละวัน</p>}
            {dayParts(entryFrom(date, kind, draft), { payType, wage }, items).map((p, i) => (
                <p key={i} className="flex justify-between gap-3 text-[15px] text-ink-muted">
                  <span>{p.label}</span>
                  <span>{hidden ? MASK : formatAmount(p.amount)}</span>
                </p>
              ))}
              <p className="mt-1.5 flex items-baseline justify-between gap-3" aria-live="polite">
                <span className="text-ink-muted">{many ? `รวม ${count} วัน ประมาณ` : daily ? `${dayWord}ได้ประมาณ` : 'ได้เพิ่มจากเงินเดือน'}</span>
                <b className="text-[26px] leading-snug">
                  {hidden ? MASK : formatAmount(dates.reduce((sum, d) => sum + dayTotal(entryFrom(d, kind, draft), { payType, wage: salaryForDate(profile, d) }, items), 0))} บาท
                </b>
              </p>
            </div>
          )}
          {errorNote}
          <PrimaryButton onClick={() => save(kind)} disabled={busy !== null || draft.base + draft.extra === 0} aria-busy={busy !== null}>
            {busy && <Spinner />}
            {busy ? 'กำลังบันทึก…' : draft.base + draft.extra === 0 ? 'ใส่ชั่วโมงก่อน' : many ? `บันทึก ${count} วัน` : 'บันทึก'}
          </PrimaryButton>
        </HoursStep>
      )}

      {deleting && (
        <DeleteEntrySheet
          entry={deleting}
          profile={profile}
          dayWord={dayWord}
          onDelete={async () => {
            await deleteEntry(date)
            onNotice(`ลบบันทึกของ ${formatDayMonth(date)} แล้ว`)
            close()
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}

type HoursStepProps = {
  kind: 'ot' | 'holiday'
  draft: HoursDraft
  onDraft: (d: HoursDraft) => void
  rates: RateKey[]
  rateOpen: boolean
  onRateOpen: (v: boolean) => void
  children: ReactNode
}

function HoursStep({ kind, draft: d, onDraft, rates, rateOpen, onRateOpen, children }: HoursStepProps) {
  const max = Math.max(BASE_MAX[kind], d.base)
  const toggle = (
    <button type="button" aria-expanded={rateOpen} onClick={() => onRateOpen(!rateOpen)} className="btn-tap h-[46px] shrink-0 rounded-[14px] px-4 text-base">
      เปลี่ยนเรท
    </button>
  )
  const setBase = (baseRate: RateKey) => onDraft({ ...d, baseRate })
  if (kind === 'ot')
    return (
      <>
        <BigHours value={d.base} max={max} onChange={(base) => onDraft({ ...d, base })} />
        <div className="flex items-center gap-2.5 rounded-2xl bg-brand-50 py-2 pr-2 pl-4">
          <span className="flex-1 text-[15px] leading-snug">
            เรท <b>{RATE_INFO[d.baseRate].label}</b>
            <br />
            ทำต่อหลังเลิกงาน
          </span>
          {toggle}
        </div>
        {rateOpen && <RateRow label="เรท OT" rates={rates} value={d.baseRate} onChange={setBase} />}
        {children}
      </>
    )
  return (
    <>
      <RowHours title="เวลางาน" hint="ไม่เกิน 8 ชม." rate={d.baseRate} value={d.base} max={max} onChange={(base) => onDraft({ ...d, base })} />
      <RowHours title="ทำต่อเป็น OT" hint="ไม่ได้ทำ ใส่ 0" rate={d.extraRate} value={d.extra} max={16} onChange={(extra) => onDraft({ ...d, extra })} />
      <div className="flex">{toggle}</div>
      {rateOpen && (
        <div className="flex flex-col gap-2">
          <RateRow label="เวลางาน" showLabel rates={rates} value={d.baseRate} onChange={setBase} />
          <RateRow label="ทำต่อ" showLabel rates={rates} value={d.extraRate} onChange={(extraRate) => onDraft({ ...d, extraRate })} />
        </div>
      )}
      {children}
    </>
  )
}

const STEP = 30
const move = (v: number, delta: number, max: number) => fromMinutes(Math.min(max * 60, Math.max(0, toMinutes(v) + delta)))
const clock = (v: number) => {
  const { h, m } = splitHours(v)
  return m === 0 ? String(h) : `${h}:${String(m).padStart(2, '0')}`
}

type HoursProps = { value: number; max: number; onChange: (v: number) => void }

function BigHours({ value, max, onChange }: HoursProps) {
  const [typing, setTyping] = useState(false)
  const btn = 'flex size-18 shrink-0 items-center justify-center rounded-full btn-tap bg-brand-50'
  return (
    <div className="flex flex-col gap-3 py-2">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="ลด 30 นาที" disabled={value <= 0} onClick={() => onChange(move(value, -STEP, max))} className={btn}>
          <IconMinus size={28} />
        </button>
        {typing ? (
          <HoursTyping label="OT" size="big" value={value} max={max} onChange={onChange} onClose={() => setTyping(false)} />
        ) : (
          <button type="button" onClick={() => setTyping(true)} aria-label={`OT ${formatDuration(value)} แตะเพื่อพิมพ์`} className="rounded-2xl px-3 text-center">
            <b key={value} className="animate-pop block text-[60px] leading-[1.1] font-bold">
              {clock(value)}
            </b>
            <span className="text-[15px] text-ink-muted">ชั่วโมง · แตะตัวเลขเพื่อพิมพ์</span>
          </button>
        )}
        <button type="button" aria-label="เพิ่ม 30 นาที" disabled={value >= max} onClick={() => onChange(move(value, STEP, max))} className={btn}>
          <IconPlus size={28} />
        </button>
      </div>
    </div>
  )
}

function RowHours({ title, hint, rate, value, max, onChange }: HoursProps & { title: string; hint: string; rate: RateKey }) {
  const [typing, setTyping] = useState(false)
  const btn = 'flex size-[54px] max-[360px]:size-11 shrink-0 items-center justify-center rounded-full btn-tap bg-brand-50'
  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-line py-3 pr-3.5 pl-[18px]">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <b className="block text-[17px] leading-snug font-semibold">{title}</b>
          <span className="block text-sm text-ink-muted">{hint}</span>
          <span className="mt-1 inline-block rounded-full bg-brand-50 px-2.5 text-sm font-semibold">{RATE_INFO[rate].label}</span>
        </div>
        {typing ? (
          // ระหว่างพิมพ์ ช่อง ชม.:นาที กับปุ่ม ✓ ใช้ที่ของปุ่ม −/+ (แถวนี้แคบ)
          <HoursTyping label={title} size="row" value={value} max={max} onChange={onChange} onClose={() => setTyping(false)} />
        ) : (
          <>
            <button type="button" aria-label={`ลด${title} 30 นาที`} disabled={value <= 0} onClick={() => onChange(move(value, -STEP, max))} className={btn}>
              <IconMinus size={24} />
            </button>
            <button type="button" onClick={() => setTyping(true)} aria-label={`${title} ${formatDuration(value)} แตะเพื่อพิมพ์`} className="h-[54px] w-[62px] max-[360px]:w-12 rounded-xl text-center text-[28px] font-bold">
              <span key={value} className="animate-pop inline-block">
                {clock(value)}
              </span>
            </button>
            <button type="button" aria-label={`เพิ่ม${title} 30 นาที`} disabled={value >= max} onClick={() => onChange(move(value, STEP, max))} className={btn}>
              <IconPlus size={24} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function RateRow({ label, showLabel, rates, value, onChange }: { label: string; showLabel?: boolean; rates: RateKey[]; value: RateKey; onChange: (k: RateKey) => void }) {
  return (
    <div className="flex items-center gap-2.5">
      {showLabel && <span className="w-[74px] shrink-0 text-[15px]">{label}</span>}
      <div role="radiogroup" aria-label={`เรท ${label}`} className="flex flex-1 gap-2">
        {rates.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={k === value} aria-label={RATE_INFO[k].label} onClick={() => onChange(k)} className="btn-option h-12 flex-1 rounded-[14px] font-semibold">
            {RATE_INFO[k].short}
          </button>
        ))}
      </div>
    </div>
  )
}
