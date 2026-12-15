import { useId, useState, type FormEvent } from 'react'
import { NetworkError } from '../../data/errors'
import { ChoiceButtons, IconButton, PrimaryButton, Card } from '../../components/ui'
import { formatAmountInput, parseAmount } from '../../domain/number'
import { formatDayMonth, formatMonthYear, parts, todayISO, type ISODate } from '../../domain/dates'
import { cycleFor, hourlyRate, formatBaht, type PayCycle } from '../../domain/pay'
import { removeSalaryChange, salaryForDate, salaryHistory, selectableCycles, setPayType, setSalary } from '../../domain/salary'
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
const DAY_OPTIONS = Array.from({ length: 28 }, (_, i) => i + 1)

type DayMode = 'end' | 'day'
/** เงินเดือนใหม่ใช้ตั้งแต่: รอบนี้ / รอบหน้า / เลือกรอบก่อน ๆ / ทุกรอบ (แก้ที่ใส่ผิด) */
type FromMode = 'this' | 'next' | 'pick' | 'all'
type ItemDraft = { key: string; id?: string; name: string; amount: string; perDay: boolean }

export type IncomeFormValue = { profile: Profile; items: IncomeItem[] }

type Props = {
  initialProfile?: Profile | null
  initialItems?: IncomeItem[]
  submitLabel: string
  onSubmit: (value: IncomeFormValue) => Promise<void>
}

const newKey = () => crypto.randomUUID()

/** คำและหน่วยตามแบบการจ่าย */
const PAY_TEXT: Record<PayType, { word: string; unit: string; placeholder: string; formula: string }> = {
  monthly: { word: 'เงินเดือน', unit: 'บาท/เดือน', placeholder: 'เช่น 18,000', formula: 'เงินเดือน ÷ 30 ÷ 8' },
  daily: { word: 'ค่าแรงรายวัน', unit: 'บาท/วัน', placeholder: 'เช่น 400', formula: 'ค่าแรงรายวัน ÷ 8' },
}

export default function IncomeForm({ initialProfile, initialItems = [], submitLabel, onSubmit }: Props) {
  const ids = useId()
  const today = todayISO()
  // ประวัติเงินเดือนที่กำลังแก้ (ลบรายการได้ก่อนกดบันทึก)
  const [history, setHistory] = useState<Profile | null>(initialProfile ?? null)
  const currentSalary = history ? salaryForDate(history, today) : null
  const [salary, setSalaryText] = useState(currentSalary !== null ? formatAmountInput(currentSalary) : '')
  const savedPayType: PayType = initialProfile?.payType ?? 'monthly'
  const [payType, setPayTypeChoice] = useState<PayType>(savedPayType)
  const [fromMode, setFromMode] = useState<FromMode>('this')
  const [pickFrom, setPickFrom] = useState<ISODate | null>(null)
  const [cutMode, setCutMode] = useState<DayMode>(initialProfile?.cutoffDay ? 'day' : 'end')
  const [cutDay, setCutDay] = useState(initialProfile?.cutoffDay ?? 20)
  const [payMode, setPayMode] = useState<DayMode>(initialProfile?.payday ? 'day' : 'end')
  const [payDay, setPayDay] = useState(initialProfile?.payday ?? 25)
  const [workWeek, setWorkWeek] = useState<WorkWeek>(initialProfile?.workWeek ?? 'mon-fri')
  const [items, setItems] = useState<ItemDraft[]>(() =>
    initialItems.map((it) => ({ key: newKey(), id: it.id, name: it.name, amount: formatAmountInput(it.amount), perDay: it.perDay })),
  )
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const salaryValue = parseAmount(salary)
  const cutoffDay = cutMode === 'day' ? cutDay : null
  const text = PAY_TEXT[payType]
  // เปลี่ยนแบบการจ่าย = ใช้ค่าใหม่กับทุกรอบ จึงไม่ต้องเลือก "ใช้ตั้งแต่"
  const payTypeChanged = history !== null && payType !== savedPayType
  const salaryChanged =
    !payTypeChanged && currentSalary !== null && salaryValue !== null && salaryValue > 0 && salaryValue !== currentSalary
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
    const errs: string[] = []
    if (salaryValue === null || salaryValue <= 0) errs.push(`ใส่${text.word}เป็นตัวเลขที่มากกว่า 0`)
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
    const days = { cutoffDay, payday: payMode === 'day' ? payDay : null, workWeek }
    let profile: Profile = { payType, salary: salaryValue, ...days }
    if (history) {
      profile = { ...history, ...days }
      if (payTypeChanged) profile = setPayType(profile, payType, salaryValue)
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
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {/* เงินเดือน / ค่าแรงรายวัน */}
      <Card className="flex flex-col gap-2 px-4 py-3.5">
        <p id={`${ids}-paytype`} className="font-semibold">
          รับเงินแบบ <span className="text-danger">*</span>
        </p>
        <div className="flex" role="group" aria-labelledby={`${ids}-paytype`}>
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
        <label htmlFor={`${ids}-salary`} className="mt-1 font-semibold">
          {text.word} <span className="text-danger">*</span>
        </label>
        <div className="flex h-13 items-center gap-2 rounded-[14px] border-[1.5px] border-sage-600 bg-card px-4 focus-within:ring-2 focus-within:ring-sage-600/30">
          <input
            id={`${ids}-salary`}
            inputMode="decimal"
            autoComplete="off"
            placeholder={text.placeholder}
            value={salary}
            onChange={(e) => setSalaryText(e.target.value)}
            onBlur={() => salaryValue !== null && setSalaryText(formatAmountInput(salaryValue))}
            className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none placeholder:font-normal placeholder:text-placeholder"
          />
          <span className="text-[15px] text-ink-muted">{text.unit}</span>
        </div>
        <p className="text-[13px] text-ink-muted">
          ค่าแรงต่อชั่วโมง = {text.formula}
          {salaryValue !== null && salaryValue > 0 && <> → {formatBaht(hourlyRate(salaryValue, payType))} บาท</>}
        </p>
        {payType === 'daily' && (
          <p className="text-[13px] text-ink-muted">ได้ค่าแรงทุกวันทำงาน วันที่ยังไม่บันทึกนับตามวันทำงานปกติด้านล่าง ตั้งแต่วันที่เริ่มใช้แอป วันลาและวันหยุดไม่ได้</p>
        )}
        {payTypeChanged && (
          <p role="status" className="rounded-xl bg-sage-25 px-3 py-2 text-[13px] text-sage-700">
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
        {!payTypeChanged && history && (history.salaryChanges ?? []).length > 0 && (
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
      </Card>

      <DayChoiceCard
        id={`${ids}-cut`}
        title="รอบตัดเงินเดือน"
        hint="ใช้แบ่งยอดโอทีเป็นรอบ ให้ตรงกับสลิปเงินเดือน"
        selectLabel="วันที่ตัดรอบ"
        mode={cutMode}
        day={cutDay}
        onMode={setCutMode}
        onDay={setCutDay}
      />
      <DayChoiceCard
        id={`${ids}-pay`}
        title="วันจ่ายเงินเดือน"
        hint="ใช้บอกว่าอีกกี่วันเงินเข้า"
        selectLabel="วันที่จ่ายเงิน"
        mode={payMode}
        day={payDay}
        onMode={setPayMode}
        onDay={setPayDay}
      />

      <Card className="flex flex-col gap-2 px-4 py-3.5">
        <div>
          <p id={`${ids}-week-title`} className="font-semibold">
            วันทำงานปกติ <span className="text-danger">*</span>
          </p>
          <p className="text-[13px] text-ink-muted">
            {payType === 'daily'
              ? 'ใช้ตั้งสถานะวันในหน้าบันทึก และนับวันที่ยังไม่บันทึกเป็นวันทำงาน'
              : 'ใช้ตั้งสถานะวันในหน้าบันทึกให้อัตโนมัติ'}
          </p>
        </div>
        <div className="flex" role="group" aria-labelledby={`${ids}-week-title`}>
          <ChoiceButtons<WorkWeek>
            label="วันทำงานปกติ"
            value={workWeek}
            onChange={setWorkWeek}
            options={[
              { value: 'mon-fri', label: 'จันทร์–ศุกร์' },
              { value: 'mon-sat', label: 'จันทร์–เสาร์' },
            ]}
          />
        </div>
      </Card>

      {/* รายได้อื่น ๆ */}
      <section className="flex flex-col gap-2" aria-labelledby={`${ids}-other`}>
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
                className="h-11 min-w-0 flex-1 rounded-xl border border-field-line bg-field px-2.5 text-[15px] outline-none focus:border-sage-600"
              />
              <input
                aria-label={`จำนวนเงินของ ${it.name || `รายการที่ ${i + 1}`} (บาท)`}
                inputMode="decimal"
                placeholder="0"
                value={it.amount}
                onChange={(e) => updateItem(it.key, { amount: e.target.value })}
                className="h-11 w-20 rounded-xl border border-field-line bg-field px-2.5 text-right text-[15px] outline-none focus:border-sage-600"
              />
              <button
                type="button"
                onClick={() => updateItem(it.key, { perDay: !it.perDay })}
                aria-label={it.perDay ? 'จ่ายต่อวัน แตะเพื่อเปลี่ยนเป็นต่อเดือน' : 'จ่ายต่อเดือน แตะเพื่อเปลี่ยนเป็นต่อวัน'}
                className="h-11 w-16 shrink-0 rounded-xl border border-field-line bg-card text-sm font-semibold text-sage-700"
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
              className="flex h-13 w-full items-center gap-2 px-1 text-[15px] font-semibold text-sage-700"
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
                className="h-9 rounded-full border border-field-line bg-card px-3 text-sm text-ink-soft"
              >
                + {s.name}
              </button>
            ))}
          </div>
        )}
        <p className="px-1 text-[13px] text-ink-muted">แตะ “/เดือน” เพื่อสลับเป็นจ่ายรายวัน (คิดตามวันที่มาทำงาน)</p>
      </section>

      {errors.length > 0 && (
        <div role="alert" className="rounded-2xl border border-danger-line bg-danger-tint px-4 py-3 text-sm text-danger">
          <ul className="list-disc pl-4">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="sticky bottom-0 -mx-4 bg-paper/95 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        <PrimaryButton type="submit" disabled={saving}>
          {saving ? 'กำลังบันทึก…' : submitLabel}
        </PrimaryButton>
      </div>
    </form>
  )
}

type DayChoiceProps = {
  id: string
  title: string
  hint: string
  selectLabel: string
  mode: DayMode
  day: number
  onMode: (m: DayMode) => void
  onDay: (d: number) => void
}

function DayChoiceCard({ id, title, hint, selectLabel, mode, day, onMode, onDay }: DayChoiceProps) {
  return (
    <Card className="flex flex-col gap-2 px-4 py-3.5">
      <div>
        <p id={`${id}-title`} className="font-semibold">
          {title} <span className="text-danger">*</span>
        </p>
        <p className="text-[13px] text-ink-muted">{hint}</p>
      </div>
      <div className="flex gap-2" role="group" aria-labelledby={`${id}-title`}>
        <ChoiceButtons
          label={title}
          value={mode}
          onChange={onMode}
          options={[
            { value: 'end', label: 'สิ้นเดือน' },
            { value: 'day', label: 'ทุกวันที่' },
          ]}
        />
        <select
          aria-label={selectLabel}
          disabled={mode === 'end'}
          value={day}
          onChange={(e) => onDay(Number(e.target.value))}
          className="h-11 w-20 rounded-xl border border-field-line bg-field px-2.5 text-base font-semibold disabled:opacity-40"
        >
          {DAY_OPTIONS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
    </Card>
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
                selected ? 'border-[1.5px] border-sage-600 bg-sage-50' : 'border border-field-line bg-card'
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-5 shrink-0 rounded-full border-2 ${selected ? 'border-[6px] border-sage-600' : 'border-line-dash'}`}
              />
              <span className="flex flex-col">
                <span className={selected ? 'font-bold text-sage-700' : ''}>{o.label}</span>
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
