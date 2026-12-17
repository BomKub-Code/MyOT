import { useId, useState, type FormEvent } from 'react'
import { NetworkError } from '../../data/errors'
import Select from '../../components/Select'
import { ChoiceButtons, IconButton, PrimaryButton, Card } from '../../components/ui'
import { formatAmountInput, parseAmount } from '../../domain/number'
import { formatDayMonth, formatMonthYear, parts, todayISO, type ISODate } from '../../domain/dates'
import { cycleFor, formatAmount, hourlyRate, paydayFor, type PayCycle } from '../../domain/pay'
import { hasWage, removeSalaryChange, removeWage, salaryForDate, salaryHistory, selectableCycles, setPayType, setSalary } from '../../domain/salary'
import ConfirmSheet from '../../components/ConfirmSheet'
import { IconTrash } from '../../components/icons'
import WhoSees from './WhoSees'
import type { IncomeItem, PayType, Profile, WorkWeek } from '../../domain/types'

/** ชื่อที่พบบ่อย กดเพื่อเพิ่มเร็ว ๆ (ผู้ใช้ตั้งชื่ออื่นเองได้) */
const SUGGESTIONS: { name: string; perDay: boolean }[] = [
  { name: 'ค่าความรู้', perDay: false },
  { name: 'ค่าอาหาร', perDay: true },
  { name: 'เบี้ยขยัน', perDay: false },
  { name: 'ค่ากะ', perDay: true },
  { name: 'ค่าตำแหน่ง', perDay: false },
  { name: 'ค่ารถ', perDay: false },
]
const MAX_ITEMS = 10
const DAY_OPTIONS = Array.from({ length: 30 }, (_, i) => i + 1)
const MAX_CUTOFF_DAY = 28

/** เงินเดือนใหม่ใช้ตั้งแต่: รอบนี้ / รอบหน้า / เลือกรอบก่อน ๆ / ทุกรอบ (แก้ที่ใส่ผิด) */
type FromMode = 'this' | 'next' | 'pick' | 'all'
type ItemDraft = { key: string; id?: string; name: string; amount: string; perDay: boolean }

export type IncomeFormValue = { profile: Profile; items: IncomeItem[] }

type Props = {
  initialProfile?: Profile | null
  initialItems?: IncomeItem[]
  submitLabel: string
  startWithHoursOnly?: boolean // เปิดมาที่ “จดชั่วโมงอย่างเดียว” (คนที่ยังไม่ใส่เงินเดือน)
  onRemoveWage?: (value: IncomeFormValue) => Promise<void>
  onSubmit: (value: IncomeFormValue) => Promise<void>
}

const newKey = () => crypto.randomUUID()

/** คำและหน่วยตามแบบการจ่าย */
const PAY_TEXT: Record<PayType, { word: string; placeholder: string; formula: string }> = {
  monthly: { word: 'เงินเดือน', placeholder: 'เช่น 18,000', formula: 'เงินเดือน ÷ 30 ÷ 8' },
  daily: { word: 'ค่าแรงรายวัน', placeholder: 'เช่น 400', formula: 'ค่าแรงรายวัน ÷ 8' },
}

export default function IncomeForm({ initialProfile, initialItems = [], submitLabel, startWithHoursOnly = false, onRemoveWage, onSubmit }: Props) {
  const ids = useId()
  const today = todayISO()
  // ประวัติเงินเดือนที่กำลังแก้ (ลบรายการได้ก่อนกดบันทึก)
  const [history, setHistory] = useState<Profile | null>(initialProfile ?? null)
  const had = history !== null && hasWage(history) // เคยใส่เงินเดือนไว้แล้ว
  const [hoursOnly, setHoursOnly] = useState(startWithHoursOnly)
  const [removing, setRemoving] = useState(false)
  const currentSalary = had ? salaryForDate(history, today) : null
  const [salary, setSalaryText] = useState(currentSalary !== null ? formatAmountInput(currentSalary) : '')
  const savedPayType: PayType = initialProfile?.payType ?? 'monthly'
  const [payType, setPayTypeChoice] = useState<PayType>(savedPayType)
  const [fromMode, setFromMode] = useState<FromMode>('this')
  const [pickFrom, setPickFrom] = useState<ISODate | null>(null)
  const [cutoffDay, setCutoffDay] = useState<number | null>(initialProfile?.cutoffDay ?? null)
  const [payday, setPayday] = useState<number | null>(initialProfile?.payday ?? null)
  const [workWeek, setWorkWeek] = useState<WorkWeek>(initialProfile?.workWeek ?? 'mon-fri')
  const [items, setItems] = useState<ItemDraft[]>(() =>
    initialItems.map((it) => ({ key: newKey(), id: it.id, name: it.name, amount: formatAmountInput(it.amount), perDay: it.perDay })),
  )
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const salaryValue = parseAmount(salary)
  const text = PAY_TEXT[payType]
  // เปลี่ยนแบบการจ่าย = ใช้ค่าใหม่กับทุกรอบ จึงไม่ต้องเลือก "ใช้ตั้งแต่"
  const payTypeChanged = had && payType !== savedPayType
  const salaryChanged =
    !payTypeChanged && currentSalary !== null && salaryValue !== null && salaryValue > 0 && salaryValue !== currentSalary
  const days = { cutoffDay, payday, workWeek }
  const overrides = history?.cutoffOverrides
  const thisCycle = cycleFor(today, cutoffDay, overrides)
  const [nextCycle, , ...pastCycles] = selectableCycles(today, cutoffDay, 12, 1, overrides)
  const pickedFrom = pickFrom && pastCycles.some((c) => c.start === pickFrom) ? pickFrom : pastCycles[0].start
  const fromDate: ISODate | null = { this: thisCycle.start, next: nextCycle.start, pick: pickedFrom, all: null }[fromMode]
  const usedNames = new Set(items.map((i) => i.name.trim()))
  const suggestions = SUGGESTIONS.filter((s) => !usedNames.has(s.name))
  const canAdd = items.length < MAX_ITEMS

  const updateItem = (key: string, patch: Partial<ItemDraft>) =>
    setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x)))
  const addItem = (name = '', perDay = false) =>
    setItems((xs) => (xs.length >= MAX_ITEMS ? xs : [...xs, { key: newKey(), name, amount: '', perDay }]))
  const removeItem = (key: string) => setItems((xs) => xs.filter((x) => x.key !== key))

  const choosePayType = (t: PayType) => {
    if (t === payType) return
    setPayTypeChoice(t)
    // ตัวเลขเดิมเป็นคนละหน่วย: ล้างช่อง ถ้ากลับมาแบบที่บันทึกไว้ให้ใช้ค่าเดิม
    setSalaryText(t === savedPayType && currentSalary !== null ? formatAmountInput(currentSalary) : '')
  }

  const validate = (): IncomeFormValue | null => {
    if (hoursOnly) {
      setErrors([])
      return { profile: { ...removeWage(history ?? { salary: 0, cutoffDay, payday }), payType, ...days }, items: [] }
    }
    const errs: string[] = []
    if (salaryValue === null || salaryValue <= 0) errs.push(`ใส่${text.word}เป็นตัวเลขที่มากกว่า 0${had ? '' : ' หรือเลือก “จดชั่วโมงอย่างเดียว”'}`)
    const outItems: IncomeItem[] = []
    items.forEach((it, i) => {
      const name = it.name.trim()
      if (name === '' && it.amount.trim() === '') return // แถวว่าง ข้ามไป
      const amount = parseAmount(it.amount)
      if (name === '') errs.push(`รายการที่ ${i + 1}: ใส่ชื่อรายการ`)
      if (amount === null) errs.push(`${name || `รายการที่ ${i + 1}`}: ใส่จำนวนเงินเป็นตัวเลข`)
      if (name !== '' && amount !== null) {
        outItems.push({ id: it.id ?? crypto.randomUUID(), name, amount, perDay: it.perDay, sortOrder: outItems.length })
      }
    })
    setErrors(errs)
    if (errs.length > 0 || salaryValue === null) return null
    let profile: Profile = { payType, salary: salaryValue, ...days }
    if (history) {
      profile = { ...history, ...days }
      if (!had || payTypeChanged) profile = setPayType(profile, payType, salaryValue)
      else if (salaryChanged) profile = setSalary(profile, salaryValue, fromDate)
    }
    return {
      profile,
      items: outItems,
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const value = validate()
    if (!value) return
    setSaving(true)
    try {
      await onSubmit(value)
    } catch (err) {
      setErrors([err instanceof NetworkError ? 'ต้องต่อเน็ตก่อนจึงจะบันทึกรายได้ได้' : 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'])
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} onInput={() => setErrors([])} noValidate className="flex flex-1 flex-col gap-5">
      {/* เงินเดือน / ค่าแรงรายวัน */}
      <div className="flex flex-col gap-3">
        <div className="flex">
          <ChoiceButtons<PayType>
            label="รับเงินแบบ"
            value={payType}
            onChange={choosePayType}
            options={[
              { value: 'monthly', label: 'รายเดือน' },
              { value: 'daily', label: 'รายวัน' },
            ]}
          />
        </div>
        {!hoursOnly && (<>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${ids}-salary`} className="font-semibold">
            {text.word} (บาท)
          </label>
          <input
            id={`${ids}-salary`}
            inputMode="decimal"
            autoComplete="off"
            placeholder={text.placeholder}
            value={salary}
            onChange={(e) => setSalaryText(e.target.value)}
            onBlur={() => salaryValue !== null && setSalaryText(formatAmountInput(salaryValue))}
            className="h-16 w-full rounded-[18px] border-[1.5px] border-icon bg-card px-5 text-[22px] font-semibold outline-none placeholder:text-lg placeholder:font-normal placeholder:text-placeholder focus:border-brand-700 focus:ring-2 focus:ring-brand-600/30"
          />
        </div>
        {(had || (salaryValue !== null && salaryValue > 0)) && <p className="rounded-2xl bg-brand-50 px-4 py-3 text-[15px] leading-relaxed">
          {salaryValue !== null && salaryValue > 0 ? `OT 1.5 เท่า ชั่วโมงละ ${formatAmount(hourlyRate(salaryValue, payType) * 1.5)} บาท` : `ค่าแรงต่อชั่วโมง = ${text.formula}`}
          {payType === 'daily' && <span className="block text-sm text-ink-muted">วันทำงานที่ยังไม่ได้ลง แอปนับค่าแรงให้ไว้ก่อน วันหยุดและวันลาไม่ได้เงินไม่นับ</span>}
        </p>}
        <WhoSees word={payType === 'daily' ? 'ค่าแรง' : 'เงินเดือน'} />
        {!had && (
          <button type="button" onClick={() => { setHoursOnly(true); setErrors([]) }} className="btn-tap h-13 rounded-[14px] text-base">
            ยังไม่ใส่ จดชั่วโมงอย่างเดียว
          </button>
        )}
        </>)}
        {hoursOnly && (
          <div className="animate-rise-in flex flex-col gap-3 rounded-[20px] bg-brand-50 px-[18px] pt-3.5 pb-4">
            <div>
              <h2 className="text-lg leading-snug font-semibold">จดชั่วโมงอย่างเดียว</h2>
              <p className="mt-0.5 text-[15px]">ลง OT ดูปฏิทิน และ Level ได้ครบ แค่ยังไม่เห็นยอดเงิน ใส่ทีหลังได้</p>
            </div>
            <button type="button" onClick={() => setHoursOnly(false)} className="btn-tap h-[46px] rounded-[14px] text-base">
              ใส่{payType === 'daily' ? 'ค่าแรง' : 'เงินเดือน'}เลย
            </button>
          </div>
        )}
        {payTypeChanged && (
          <p role="status" className="rounded-xl bg-brand-25 px-3 py-2 text-[13px] text-brand-700">
            เปลี่ยนเป็น{payType === 'daily' ? 'รายวัน' : 'รายเดือน'}แล้ว ยอดทุกรอบรวมถึงรอบก่อน ๆ จะคิดใหม่ด้วย{text.word}นี้
            และประวัติ{PAY_TEXT[savedPayType].word}เดิมจะถูกล้าง
          </p>
        )}
        {salaryChanged && (
          <SalaryFromChoice
            id={`${ids}-from`}
            word={text.word}
            mode={fromMode}
            onMode={setFromMode}
            thisCycle={thisCycle}
            nextCycle={nextCycle}
            pastCycles={pastCycles}
            pickFrom={pickedFrom}
            onPick={setPickFrom}
          />
        )}
        {!payTypeChanged && had && (history.salaryChanges ?? []).length > 0 && (
          <SalaryHistoryList
            profile={history}
            word={text.word}
            onRemove={(from) => {
              const next = removeSalaryChange(history, from)
              setHistory(next)
              setSalaryText(formatAmountInput(salaryForDate(next, today)))
            }}
          />
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex min-w-0 flex-col gap-1.5 font-semibold">
            บริษัทตัดรอบ
            <DaySelect value={cutoffDay} onChange={setCutoffDay} max={MAX_CUTOFF_DAY} />
          </label>
          {!hoursOnly && (
            <label className="flex min-w-0 flex-col gap-1.5 font-semibold">
              เงินเดือนออก
              <DaySelect value={payday} onChange={setPayday} />
            </label>
          )}
        </div>
        <p className="text-[15px] leading-relaxed" role="status">
          รอบนี้ {cycleRange(thisCycle)}
          {!hoursOnly && ` · เงินออก ${formatDayMonth(paydayFor(thisCycle, { ...days, paydayOverrides: history?.paydayOverrides }))}`}
          <span className="block text-ink-muted">ดูได้จากสลิป ไม่แน่ใจแก้ทีหลังได้</span>
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="font-semibold" aria-hidden="true">
          ปกติทำงานวันไหน
        </p>
        <div className="flex">
          <ChoiceButtons<WorkWeek>
            label="ปกติทำงานวันไหน"
            value={workWeek}
            onChange={setWorkWeek}
            options={[
              { value: 'mon-fri', label: 'จันทร์–ศุกร์' },
              { value: 'mon-sat', label: 'จันทร์–เสาร์' },
            ]}
          />
        </div>
      </div>

      {/* รายได้อื่น ๆ */}
      {!hoursOnly && <section className="flex flex-col gap-2" aria-labelledby={`${ids}-other`}>
        <div className="px-1">
          <h2 id={`${ids}-other`} className="font-semibold">
            รายได้อื่น ๆ <span className="text-sm font-normal text-ink-muted">(ถ้ามี)</span>
          </h2>
          <p className="text-[13px] text-ink-muted">ตั้งชื่อเองได้ตามที่บริษัทของคุณจ่าย</p>
        </div>
        <Card className="px-3 py-1">
          {items.map((it, i) => (
            <div key={it.key} className="flex min-h-14 items-center gap-1.5 border-b border-divider">
              <input
                aria-label={`ชื่อรายการที่ ${i + 1}`}
                placeholder="ชื่อรายการ"
                maxLength={60}
                value={it.name}
                onChange={(e) => updateItem(it.key, { name: e.target.value })}
                className="h-11 min-w-0 flex-1 rounded-xl border border-field-line bg-field px-2.5 text-[15px] outline-none focus:border-brand-600"
              />
              <input
                aria-label={`จำนวนเงินของ ${it.name || `รายการที่ ${i + 1}`} (บาท)`}
                inputMode="decimal"
                placeholder="0"
                value={it.amount}
                onChange={(e) => updateItem(it.key, { amount: e.target.value })}
                className="h-11 w-20 rounded-xl border border-field-line bg-field px-2.5 text-right text-[15px] outline-none focus:border-brand-600"
              />
              <button
                type="button"
                onClick={() => updateItem(it.key, { perDay: !it.perDay })}
                aria-label={it.perDay ? 'จ่ายต่อวัน แตะเพื่อเปลี่ยนเป็นต่อเดือน' : 'จ่ายต่อเดือน แตะเพื่อเปลี่ยนเป็นต่อวัน'}
                className="btn-tap h-11 w-16 shrink-0 rounded-xl text-sm"
              >
                {it.perDay ? '/วัน' : '/เดือน'}
              </button>
              <IconButton label={`ลบ ${it.name || `รายการที่ ${i + 1}`}`} onClick={() => removeItem(it.key)} className="w-9">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12" />
                  <path d="M18 6L6 18" />
                </svg>
              </IconButton>
            </div>
          ))}
          {canAdd && (
            <button
              type="button"
              onClick={() => addItem()}
              className="btn-tap my-2.5 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px]"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>
              เพิ่มรายการรายได้
            </button>
          )}
        </Card>
        {canAdd && suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1" aria-label="เพิ่มจากชื่อที่พบบ่อย">
            {suggestions.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => addItem(s.name, s.perDay)}
                className="btn-tap h-10 rounded-full px-3.5 text-sm"
              >
                + {s.name}
              </button>
            ))}
          </div>
        )}
        <p className="px-1 text-[13px] text-ink-muted">แตะ “/เดือน” เพื่อสลับเป็นจ่ายรายวัน (คิดตามวันที่มาทำงาน)</p>
      </section>}

      {had && onRemoveWage && (
        <button type="button" onClick={() => setRemoving(true)} className="h-13 rounded-2xl border-[1.5px] border-danger font-semibold text-danger">
          ลบ{PAY_TEXT[savedPayType].word}ออกจากแอป
        </button>
      )}
      {removing && onRemoveWage && (
        <ConfirmSheet
          icon={<IconTrash size={24} />}
          title={`ลบ${PAY_TEXT[savedPayType].word}ไหม`}
          confirmLabel="ลบ"
          busyLabel="กำลังลบ…"
          cancelLabel="ไม่ลบ"
          errorText="ลบไม่สำเร็จ เช็กเน็ตแล้วลองใหม่อีกครั้ง"
          onConfirm={() => onRemoveWage({ profile: removeWage(history!), items: [] })}
          onClose={() => setRemoving(false)}
        >
          <p>รายได้อื่นและรายการหักจะถูกลบด้วย กู้คืนไม่ได้</p>
          <p>ชั่วโมง OT ปฏิทิน และ Level ยังอยู่ครบ</p>
        </ConfirmSheet>
      )}

      <div className="sticky bottom-0 -mx-[18px] mt-auto bg-paper/95 px-[18px] pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur">
        {errors.length > 0 && (
          <div role="alert" className="mb-2.5 rounded-2xl border border-danger-line bg-danger-tint px-4 py-3 text-sm text-danger">
            <ul className="list-disc pl-4">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}
        <PrimaryButton type="submit" disabled={saving} aria-busy={saving}>
          {saving ? 'กำลังบันทึก…' : submitLabel}
        </PrimaryButton>
      </div>
    </form>
  )
}

function DaySelect({ value, onChange, max = 30 }: { value: number | null; onChange: (d: number | null) => void; max?: number }) {
  return (
    <Select value={value ?? 'end'} onChange={(e) => onChange(e.target.value === 'end' ? null : Number(e.target.value))}>
      <option value="end">สิ้นเดือน</option>
      {DAY_OPTIONS.slice(0, max).map((d) => (
        <option key={d} value={d}>
          วันที่ {d}
        </option>
      ))}
    </Select>
  )
}

const yearShort = (d: ISODate) => String(parts(d).year + 543).slice(-2)
const cycleRange = (c: PayCycle) => `${formatDayMonth(c.start)} – ${formatDayMonth(c.end)}`

type FromChoiceProps = {
  id: string
  word: string
  mode: FromMode
  onMode: (m: FromMode) => void
  thisCycle: PayCycle
  nextCycle: PayCycle
  pastCycles: PayCycle[]
  pickFrom: ISODate
  onPick: (d: ISODate) => void
}

function SalaryFromChoice({ id, word, mode, onMode, thisCycle, nextCycle, pastCycles, pickFrom, onPick }: FromChoiceProps) {
  const options: { value: FromMode; label: string; hint: string }[] = [
    { value: 'this', label: 'รอบนี้', hint: cycleRange(thisCycle) },
    { value: 'next', label: 'รอบหน้า', hint: cycleRange(nextCycle) },
    { value: 'pick', label: 'รอบก่อนหน้า', hint: `เลือกรอบที่เริ่มได้${word}ใหม่` },
    { value: 'all', label: 'ทุกรอบ', hint: 'ใช้เมื่อใส่ตัวเลขผิด ยอดย้อนหลังจะเปลี่ยนตาม' },
  ]
  return (
    <div className="mt-1 flex flex-col gap-2 border-t border-divider pt-3">
      <p id={`${id}-title`} className="font-semibold">
        ใช้{word}ใหม่ตั้งแต่
      </p>
      <div role="radiogroup" aria-labelledby={`${id}-title`} className="flex flex-col gap-2">
        {options.map((o) => {
          const selected = o.value === mode
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onMode(o.value)}
              className={`flex min-h-13 items-center gap-3 rounded-xl px-3 py-2 text-left ${
                selected ? 'border-[1.5px] border-brand-600 bg-brand-50' : 'border-[1.5px] border-icon bg-card'
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-5 shrink-0 rounded-full border-2 ${selected ? 'border-[6px] border-brand-600' : 'border-line-dash'}`}
              />
              <span className="flex flex-col">
                <span className={selected ? 'font-bold text-brand-700' : ''}>{o.label}</span>
                <span className="text-[13px] text-ink-muted">{o.hint}</span>
              </span>
            </button>
          )
        })}
      </div>
      {mode === 'pick' && (
        <select
          aria-label={`รอบที่เริ่มใช้${word}ใหม่`}
          value={pickFrom}
          onChange={(e) => onPick(e.target.value)}
          className="h-12 rounded-xl border border-field-line bg-field px-2.5 text-base"
        >
          {pastCycles.map((c) => (
            <option key={c.start} value={c.start}>
              รอบ{formatMonthYear(c.year, c.month)} ({cycleRange(c)})
            </option>
          ))}
        </select>
      )}
      <p className="text-[13px] text-ink-muted">รอบก่อนหน้านั้นยังคิดด้วย{word}เดิม</p>
    </div>
  )
}

function SalaryHistoryList({ profile, word, onRemove }: { profile: Profile; word: string; onRemove: (from: ISODate) => void }) {
  return (
    <div className="mt-1 flex flex-col border-t border-divider pt-3">
      <p className="font-semibold">ประวัติ{word}</p>
      <ul className="flex flex-col">
        {salaryHistory(profile).map((h) => (
          <li key={h.from ?? 'start'} className="flex min-h-12 items-center gap-2 border-b border-divider last:border-b-0">
            <span className="flex-1 text-[15px] text-ink-soft">
              {h.from ? `ตั้งแต่ ${formatDayMonth(h.from)} ${yearShort(h.from)}` : 'ตั้งต้น'}
            </span>
            <span className="font-semibold tabular-nums">{formatAmountInput(h.salary)}</span>
            {h.from ? (
              <IconButton label={`ลบ${word}ที่ใช้ตั้งแต่ ${formatDayMonth(h.from)}`} onClick={() => onRemove(h.from!)} className="w-9">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12" />
                  <path d="M18 6L6 18" />
                </svg>
              </IconButton>
            ) : (
              <span className="w-9" aria-hidden="true" />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
