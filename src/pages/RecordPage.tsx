import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { IconChevronDown, IconEye, IconEyeOff, IconTrash } from '../components/icons'
import { Card, ChoiceButtons, DrawnCheck, PrimaryButton, Segmented, Spinner } from '../components/ui'
import LoadError from '../components/LoadError'
import { Bone } from '../components/Skeleton'
import { useDataActions, useEntryQuery, useProfileQuery } from '../data/queries'
import { formatThaiDate, isISODate, todayISO, type ISODate } from '../domain/dates'
import { dayTotal } from '../domain/dayRecord'
import { defaultStatusFor, firstRecordDate, formatBaht, isPaidLeave, lastRecordDate } from '../domain/pay'
import {
  DAILY_MODE_OPTIONS, HOLIDAY_WORK_HOURS, dailyHiddenCount, dailyHours, dailyModeOf, dailyRateHint, dailyRates,
  statusOfDailyMode, type DailyMode,
} from '../domain/dailyDay'
import { guideSteps, hoursCta, hoursGuide, nextStep, prevStep, type GuideStep } from '../domain/guide'
import { RATE_INFO, rateHint, visibleRates, type RateKey } from '../domain/rates'
import { hasWage, salaryForDate } from '../domain/salary'
import type { DayStatus, OtEntry, Profile } from '../domain/types'
import FirstSavedSheet from '../features/guide/FirstSavedSheet'
import Spotlight from '../features/guide/Spotlight'
import { useFirstUse } from '../features/guide/useFirstUse'
import DeleteEntrySheet from '../features/record/DeleteEntrySheet'
import HoursStepper from '../features/record/HoursStepper'
import { MASK, useHideAmounts } from '../lib/useHideAmounts'
import { useShowAllRates } from '../lib/useShowAllRates'

const STATUS_OPTIONS: { value: DayStatus; label: string }[] = [
  { value: 'work', label: 'วันทำงาน' },
  { value: 'off', label: 'วันหยุด' },
  { value: 'leave', label: 'ลา' },
]

/** ลงแบบละเอียด: ใส่ได้หลายเรท หมายเหตุ และลบ (ปกติใช้แผ่นลงบันทึก) · /record = วันนี้, /record/:date = วันอื่น (ย้อนหลังหรือแก้ไข) */
export default function RecordRoute() {
  const { date } = useParams()
  const today = todayISO()
  if (date !== undefined && !isISODate(date)) return <Navigate to="/record" replace />
  const target = date ?? today
  // key ทำให้ฟอร์มเริ่มใหม่ทุกครั้งที่เปลี่ยนวัน
  return <RecordPage key={target} date={target} isToday={target === today} today={today} />
}

function RecordPage({ date, isToday, today }: { date: ISODate; isToday: boolean; today: ISODate }) {
  // ข้อมูลมาจากที่จำไว้ → เคยเปิดแล้ว/โหลดล่วงหน้าแล้ว แสดงทันที ไม่ต้องรอ
  const profile = useProfileQuery().data
  const { data: entry, error } = useEntryQuery(date)
  if (error) return <LoadError />
  if (!profile || entry === undefined) return <RecordSkeleton />
  // ลงข้อมูลใหม่ได้ในช่วงที่กำหนด (บันทึกนอกช่วงที่มีอยู่แล้วยังเปิดแก้ได้)
  const recordFrom = firstRecordDate(profile)
  if (!entry && ((recordFrom && date < recordFrom) || date > lastRecordDate(profile, today))) return <Navigate to="/record" replace />
  return <RecordForm date={date} isToday={isToday} today={today} profile={profile} entry={entry} />
}

/** โครงหน้าบันทึกขนาดเท่าของจริง (เห็นเฉพาะครั้งแรกบนเครื่องที่ยังไม่มีข้อมูล) */
function RecordSkeleton() {
  return (
    <div aria-busy="true" aria-label="กำลังโหลด" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Bone className="h-4 w-56" />
        <Bone className="h-8 w-60" />
      </div>
      <Bone className="h-[52px] w-full rounded-2xl" />
      <Bone className="h-4 w-40" />
      <span aria-hidden="true" className="block h-[226px] animate-pulse rounded-[20px] border border-line bg-card" />
      <Bone className="h-4 w-20" />
      <Bone className="h-[52px] w-full rounded-[14px]" />
    </div>
  )
}

type FormProps = { date: ISODate; isToday: boolean; today: ISODate; profile: Profile; entry: OtEntry | null }

function RecordForm({ date, isToday, today, profile, entry }: FormProps) {
  const { saveEntry, deleteEntry } = useDataActions()
  const navigate = useNavigate()
  const { hidden, toggle } = useHideAmounts()
  const [status, setStatus] = useState<DayStatus>(entry?.status ?? defaultStatusFor(date, profile.workWeek))
  const [h15, setH15] = useState(entry?.hours15 ?? 0)
  const [h1, setH1] = useState(entry?.hours1 ?? 0)
  const [h2, setH2] = useState(entry?.hours2 ?? 0)
  const [h3, setH3] = useState(entry?.hours3 ?? 0)
  const [note, setNote] = useState(entry?.note ?? '')
  const payType = profile.payType ?? 'monthly'
  const [leavePaid, setLeavePaid] = useState(entry?.status === 'leave' ? isPaidLeave(entry, payType) : true)
  // รายวัน: เลือก "ทำงานปกติ / ทำงานวันหยุด / หยุด / ลา" แทนสถานะวัน
  const isDaily = profile.payType === 'daily'
  const [mode, setMode] = useState<DailyMode>(() => dailyModeOf(entry, defaultStatusFor(date, profile.workWeek)))
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [toastLeaving, setToastLeaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const showToast = (msg: string) => {
    setToastLeaving(false)
    setToast(msg)
  }

  // ที่จำไว้อาจเก่า (เช่น บันทึกจากอีกเครื่อง) แล้วข้อมูลใหม่มาทีหลัง → เติมช่องด้วยค่าล่าสุด
  // ไม่อย่างนั้นช่องค้างค่าเก่า และกดบันทึกแล้วจะเขียนทับชั่วโมงจริง
  // (หลังกดบันทึกเอง ค่าใหม่คือค่าในช่องอยู่แล้ว เติมซ้ำก็ได้ค่าเดิม)
  const [syncedEntry, setSyncedEntry] = useState(entry)
  if (entry !== syncedEntry && JSON.stringify(entry) !== JSON.stringify(syncedEntry)) {
    setSyncedEntry(entry)
    setStatus(entry?.status ?? defaultStatusFor(date, profile.workWeek))
    setH15(entry?.hours15 ?? 0)
    setH1(entry?.hours1 ?? 0)
    setH2(entry?.hours2 ?? 0)
    setH3(entry?.hours3 ?? 0)
    setNote(entry?.note ?? '')
    setLeavePaid(entry?.status === 'leave' ? isPaidLeave(entry, payType) : true)
    setMode(dailyModeOf(entry, defaultStatusFor(date, profile.workWeek)))
  }

  // แถบแจ้งเตือนค้าง 2.5 วิ แล้วเลื่อนขึ้นหายไป (ออกเร็วกว่าเข้า)
  useEffect(() => {
    if (!toast) return
    const leave = setTimeout(() => setToastLeaving(true), 2300)
    const t = setTimeout(() => setToast(null), 2500)
    return () => {
      clearTimeout(leave)
      clearTimeout(t)
    }
  }, [toast])

  useEffect(() => {
    if (!justSaved) return
    const t = setTimeout(() => setJustSaved(false), 1400)
    return () => clearTimeout(t)
  }, [justSaved])

  const formHours = { hours1: h1, hours15: h15, hours2: h2, hours3: h3 }
  const isLeave = isDaily ? mode === 'leave' : status === 'leave'
  const noHours = isDaily ? mode === 'off' || mode === 'leave' : isLeave
  const hours = isDaily
    ? dailyHours(mode, formHours)
    : isLeave
      ? { hours1: 0, hours15: 0, hours2: 0, hours3: 0 }
      : formHours
  const draft: OtEntry = {
    workDate: date,
    status: isDaily ? statusOfDailyMode(mode) : status,
    ...hours,
    ...(isLeave ? { leavePaid } : {}),
    note: note.trim(),
  }
  const chooseMode = (m: DailyMode) => {
    setMode(m)
    if (m === 'holiday' && h2 === 0) setH2(HOLIDAY_WORK_HOURS)
  }
  // รายวัน: รวมค่าแรงของวันนั้นด้วย (ไม่รวมถ้าเป็นวันที่ได้ 2 เท่าแทน) / รายเดือน: เฉพาะ OT
  const money = hasWage(profile)
  const amount = dayTotal(draft, { payType, wage: salaryForDate(profile, date) }, [])
  const [showAllRates, setShowAllRates] = useShowAllRates()
  const fields: Record<RateKey, [number, (v: number) => void]> = {
    hours1: [h1, setH1],
    hours15: [h15, setH15],
    hours2: [h2, setH2],
    hours3: [h3, setH3],
  }
  const shown = isDaily ? dailyRates(mode, formHours, showAllRates) : visibleRates(profile.payType, formHours, showAllRates)
  const hiddenCount = isDaily ? dailyHiddenCount(mode, shown) : 4 - shown.length
  const hintFor = (k: RateKey) => (isDaily ? dailyRateHint(k, mode) : rateHint(k, profile.payType))
  const existed = entry !== null

  // ไกด์: เปิดจาก ฉัน › วิธีใช้ (?guide=1)
  const [params, setParams] = useSearchParams()
  const replay = params.get('guide') === '1'
  const { firstUse, markSeen } = useFirstUse(today)
  const [guide, setGuide] = useState<'auto' | 'closed' | 'saved' | GuideStep>('auto')
  const step: GuideStep | null =
    typeof guide === 'number' ? guide : guide === 'auto' && isToday && replay ? 1 : null
  const dayRef = useRef<HTMLDivElement>(null)
  const hoursRef = useRef<HTMLDivElement>(null)
  const saveRef = useRef<HTMLDivElement>(null)
  const closeGuide = () => {
    markSeen()
    setGuide('closed')
    if (replay) setParams({}, { replace: true })
  }

  // เก็บสำเนาไว้แสดงในแผ่นยืนยัน เพราะพอลบแล้ว entry จะว่างก่อนแผ่นปิดเสร็จ
  const [deleting, setDeleting] = useState<OtEntry | null>(null)

  const save = async () => {
    const isFirstSave = firstUse // จำไว้ก่อน เพราะบันทึกแล้วจะไม่ใช่ครั้งแรกอีก
    setSaving(true)
    try {
      await saveEntry(draft)
      setJustSaved(true) // ปุ่มขึ้น ✓ ชั่วครู่
      if (step) closeGuide()
      if (isFirstSave) {
        markSeen()
        setGuide('saved')
        return
      }
      showToast(
        navigator.onLine ? (existed ? 'บันทึกการแก้ไขแล้ว' : ahead ? 'ลงล่วงหน้าแล้ว นับให้เมื่อถึงวันนั้น' : 'บันทึกแล้ว') : 'บันทึกในเครื่องแล้ว จะส่งเมื่อมีเน็ต',
      )
    } catch {
      if (step) setGuide('closed') // ให้เห็นข้อความเตือน (ยังไม่นับว่าดูไกด์จบ)
      showToast('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    await deleteEntry(date) // ลบไม่สำเร็จ แผ่นยืนยันจะบอกเอง
    setStatus(defaultStatusFor(date, profile.workWeek))
    setMode(dailyModeOf(null, defaultStatusFor(date, profile.workWeek)))
    setH15(0)
    setH1(0)
    setH2(0)
    setH3(0)
    setNote('')
    showToast('ลบบันทึกแล้ว')
  }

  const recordTo = lastRecordDate(profile, today)
  const ahead = date > today
  const goToDate = (d: string) => {
    if (!isISODate(d) || d > recordTo) return
    navigate(d === today ? '/record' : `/record/${d}`)
  }

  const subtitle = existed ? 'แก้ไขบันทึก' : ahead ? 'ลงล่วงหน้า' : isToday ? 'บันทึกวันนี้' : 'บันทึกย้อนหลัง'
  const dayWord = isToday ? 'วันนี้' : 'วันนั้น'
  const guideDay = isDaily ? mode : status
  const recordFrom = firstRecordDate(profile)
  const savedMessage = [
    navigator.onLine ? '' : 'บันทึกในเครื่องแล้ว จะส่งเมื่อมีเน็ต',
    amount > 0 && !hidden ? `${isDaily ? '' : 'OT'}${dayWord}${isDaily ? 'ได้' : ''}ประมาณ ${formatBaht(amount)} บาท` : '',
    'พรุ่งนี้เปิดแอปมาทำแบบเดิมได้เลย',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="animate-rise-in flex flex-col gap-4">
      <header className="flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[15px] text-ink-muted">{subtitle} · แตะวันที่เพื่อเปลี่ยนวัน</p>
          {!isToday && (
            <Link to="/record" className="btn-tap flex min-h-11 shrink-0 items-center rounded-full px-3.5 text-sm">
              กลับไปวันนี้
            </Link>
          )}
        </div>
        <h1 className="text-2xl leading-snug font-bold">
          <label className="btn-tap relative mt-1 inline-flex min-h-13 cursor-pointer items-center gap-2 rounded-2xl px-3.5 text-xl has-focus-visible:outline-2">
            {formatThaiDate(date)}
            <IconChevronDown />
            <input
              type="date"
              aria-label={`เปลี่ยนวันที่ ตอนนี้คือ ${formatThaiDate(date)}`}
              value={date}
              min={firstRecordDate(profile) ?? undefined}
              max={recordTo}
              onChange={(e) => goToDate(e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        </h1>
      </header>

      <div className="flex flex-col gap-4 duo:grid duo:grid-cols-2 duo:items-start duo:gap-6">
      <div className="flex min-w-0 flex-col gap-4">
      <div ref={dayRef}>
        {isDaily ? (
          <Segmented label={`${dayWord}ไปทำงานแบบไหน`} options={DAILY_MODE_OPTIONS} value={mode} onChange={chooseMode} grid />
        ) : (
          <Segmented label="สถานะวัน" options={STATUS_OPTIONS} value={status} onChange={setStatus} />
        )}
      </div>

      {noHours ? (
        <div className="animate-rise-in flex min-h-[140px] flex-col justify-center gap-1.5 rounded-[20px] border border-chip-line bg-chip p-5">
          <span className="text-[17px] font-semibold">{isLeave ? 'วันลา' : 'วันหยุด'}</span>
          <span className="text-[15px] leading-relaxed text-ink-2">
            {isLeave
              ? leavePaid
                ? !money ? 'วันลาที่บริษัทจ่ายเงิน' : isDaily ? 'ได้ค่าแรงของวันนั้น' : 'เงินเดือนเท่าเดิม'
                : !money ? 'วันลาที่บริษัทไม่จ่ายเงิน' : isDaily ? 'ไม่นับค่าแรงวันนั้น' : 'หักเงินเดือน 1 วัน (เงินเดือน ÷ 30)'
              : `${dayWord}ไม่ได้ไปทำงาน${money ? ' ไม่ได้ค่าแรง' : ''} ถ้าไปทำงานให้เลือก “ทำงานวันหยุด”`}
          </span>
          {isLeave && (
            <div className="mt-2 flex">
              <ChoiceButtons
                label="ลาแบบไหน"
                value={leavePaid ? 'paid' : 'unpaid'}
                onChange={(v) => setLeavePaid(v === 'paid')}
                options={[
                  { value: 'paid', label: 'ลาได้เงิน' },
                  { value: 'unpaid', label: 'ลาไม่ได้เงิน' },
                ]}
              />
            </div>
          )}
        </div>
      ) : (
        <section className="animate-rise-in flex flex-col gap-2" aria-labelledby="hours-title">
          <div ref={hoursRef} className="flex flex-col gap-2">
            <h2 id="hours-title" className="text-[15px] font-semibold text-ink-soft">
              {isDaily && mode === 'holiday' ? 'ชั่วโมงทำงานแยกตามเรท' : 'ชั่วโมง OT แยกตามเรท'} <span className="font-normal text-ink-muted">· แตะตัวเลขเพื่อพิมพ์</span>
            </h2>
            <Card className="rounded-[20px] px-4 py-1">
              {/* เรทตามแบบการจ่าย (รายเดือน 1/1.5/3, รายวัน 1.5/2/3) เรียงจากต่ำไปสูง */}
              {shown.map((k) => (
                <HoursStepper
                  key={k}
                  label={RATE_INFO[k].label}
                  hint={hintFor(k)}
                  color={RATE_INFO[k].dot}
                  value={fields[k][0]}
                  onChange={fields[k][1]}
                />
              ))}
            </Card>
          </div>
          {(hiddenCount > 0 || showAllRates) && (
            <button
              type="button"
              onClick={() => setShowAllRates(!showAllRates)}
              aria-expanded={showAllRates}
              className="btn-tap flex min-h-11 items-center self-start rounded-full px-4 text-sm"
            >
              {showAllRates ? 'แสดงเฉพาะเรทที่ใช้' : 'บริษัทจ่ายเรทอื่นด้วย? แสดงทุกเรท'}
            </button>
          )}
        </section>
      )}

      </div>

      <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="note" className="text-[15px] leading-6 font-semibold text-ink-soft">
          หมายเหตุ
        </label>
        <input
          id="note"
          maxLength={200}
          placeholder="เช่น ช่วยไลน์ 2 / เข้ากะดึก"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="h-13 rounded-[14px] border border-field-line bg-card px-4 outline-none placeholder:text-placeholder focus:border-brand-600"
        />
      </div>

      <div className="flex flex-col gap-3">
        <div ref={saveRef} className="flex flex-col gap-3">
          {money && (
            <div className="flex h-15 items-center gap-1.5 rounded-2xl bg-brand-25 pr-1.5 pl-[18px]">
              <span className="flex-1 text-ink-3">
                {dayWord}{amount < 0 ? 'หัก' : 'ได้'} <span className="text-[13px] text-ink-soft">(ประมาณ)</span>
              </span>
              <span className="text-[26px] font-bold tabular-nums">
                <span key={amount} className="inline-block animate-pop">
                  {hidden ? MASK : formatBaht(Math.abs(amount))}
                </span>{' '}
                <span className="text-base font-medium">บาท</span>
              </span>
              <button
                type="button"
                onClick={toggle}
                aria-label={hidden ? 'แสดงยอดเงิน' : 'ซ่อนยอดเงิน'}
                aria-pressed={hidden}
                className="btn-tap flex size-11 items-center justify-center rounded-full"
              >
                {hidden ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>
          )}
          <PrimaryButton onClick={save} disabled={saving} aria-busy={saving}>
            {saving && <Spinner />}
            {justSaved && !saving && <DrawnCheck />}
            {saving ? 'กำลังบันทึก…' : justSaved ? 'บันทึกแล้ว' : existed ? 'บันทึกการแก้ไข' : 'บันทึก'}
          </PrimaryButton>
        </div>
        {existed && (
          <button
            type="button"
            onClick={() => setDeleting(entry)}
            className="flex h-13 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-danger bg-card font-semibold text-danger"
          >
            <IconTrash />
            ลบบันทึกของ{dayWord}
          </button>
        )}
      </div>

      </div>
      </div>

      {step && (
        <Spotlight
          key={step}
          target={step === 1 ? dayRef : step === 2 ? hoursRef : saveRef}
          side={step === 3 ? 'above' : 'below'}
          aim={step === 1 ? 0.16 : step === 2 ? 0.89 : 0.5}
          step={guideSteps(noHours).indexOf(step) + 1}
          total={guideSteps(noHours).length}
          {...(step === 1
            ? { title: 'วันนี้ไปทำงานไหม', body: 'แตะปุ่มให้ตรงกับวันนี้ ปุ่มสีทึบคืออันที่เลือกอยู่' }
            : step === 2
              ? hoursGuide(profile.payType, guideDay)
              : { title: 'กดบันทึกได้เลย', body: `${money ? 'แอปคิดเงินของวันนี้ให้แล้ว ' : ''}ถ้าใส่ผิด กลับมาแก้ทีหลังได้เสมอ` })}
          onEscape={closeGuide}
        >
          {step === 1 ? (
            <button type="button" onClick={closeGuide} className="btn-option h-12 flex-1 rounded-xl font-semibold">
              ข้ามไกด์
            </button>
          ) : (
            <button type="button" onClick={() => setGuide(prevStep(step, noHours))} className="btn-option h-12 flex-1 rounded-xl font-semibold">
              ย้อนกลับ
            </button>
          )}
          {step !== 3 && (
            <button type="button" onClick={() => setGuide(nextStep(step, noHours))} className="h-12 flex-[1.6] rounded-xl bg-brand-600 font-semibold text-white">
              {step === 1 ? 'ถูกแล้ว ไปต่อ' : hoursCta(guideDay, hours.hours1 + hours.hours15 + hours.hours2 + hours.hours3 > 0)}
            </button>
          )}
          {step === 3 && replay && (
            <button type="button" onClick={closeGuide} className="btn-tap h-12 flex-1 rounded-xl">
              จบไกด์
            </button>
          )}
        </Spotlight>
      )}
      {deleting && (
        <DeleteEntrySheet
          entry={deleting}
          profile={profile}
          dayWord={dayWord}
          onDelete={remove}
          onClose={() => setDeleting(null)}
        />
      )}
      {guide === 'saved' && (
        <FirstSavedSheet homeLabel={money ? 'ดูยอดเงินรอบนี้' : 'ดู OT รอบนี้'} message={savedMessage} canBackfill={(recordFrom ?? '') < today} onClose={() => setGuide('closed')} />
      )}

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-0 z-20 flex justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        {toast && <p key={toast} className={`${toastLeaving ? 'animate-lift-out' : 'animate-drop-in'} rounded-full bg-ink px-4 py-2.5 text-sm text-on-ink shadow-lg`}>{toast}</p>}
      </div>
    </div>
  )
}
