import { useState, type FormEvent, type ReactNode } from 'react'
import { IconClose } from '../../components/icons'
import { Card, ChoiceButtons, IconButton, PrimaryButton, Switch } from '../../components/ui'
import { NetworkError } from '../../data/errors'
import { autoSso, deductionRows, fundAmount, MAX_FUND_PERCENT, MAX_OTHERS, ssoMax } from '../../domain/deductions'
import { formatAmountInput, parseAmount } from '../../domain/number'
import { formatAmount, formatBaht, type CycleSummary } from '../../domain/pay'
import type { Deductions } from '../../domain/types'
import { MASK, useHideAmounts } from '../../lib/useHideAmounts'

const SUGGESTIONS = ['ภาษี', 'กยศ.', 'สหกรณ์', 'ค่าชุด', 'ค่าหอ']
const INPUT = 'h-[54px] min-w-0 rounded-2xl border-[1.5px] border-icon bg-card outline-none placeholder:font-normal placeholder:text-placeholder focus:border-brand-700 focus:ring-2 focus:ring-brand-600/30'

type Unit = NonNullable<Deductions['fund']>['unit']
type Row = { key: string; name: string; amount: string }

type Props = {
  initial: Deductions
  summary: CycleSummary // ของรอบนี้ ใช้คิดตัวเลขให้เห็นทันที
  year: number
  onSave: (d: Deductions) => Promise<void>
}

export default function DeductForm({ initial, summary: s, year, onSave }: Props) {
  const { hidden } = useHideAmounts()
  const daily = s.payType === 'daily'
  const wages = s.salary + s.leave.amount
  const wageWord = daily ? 'ค่าแรงรอบนี้' : 'เงินเดือน'

  const [sso, setSso] = useState(initial.sso !== null)
  const [ssoHow, setSsoHow] = useState<'auto' | 'slip'>(typeof initial.sso === 'number' ? 'slip' : 'auto')
  // รายวัน: ยอดของรอบที่ยังไม่จบไม่ใช่ตัวเลขในสลิป จึงไม่เติมให้
  const [ssoText, setSsoText] = useState(typeof initial.sso === 'number' ? formatAmountInput(initial.sso) : daily ? '' : formatAmountInput(autoSso(wages, year)))
  const [fund, setFund] = useState(initial.fund !== null)
  const [unit, setUnit] = useState<Unit>(initial.fund?.unit ?? 'percent')
  const [fundText, setFundText] = useState<Record<Unit, string>>({
    percent: initial.fund?.unit === 'percent' ? String(initial.fund.value) : '3',
    baht: initial.fund?.unit === 'baht' ? formatAmountInput(initial.fund.value) : '',
  })
  const [others, setOthers] = useState<Row[]>(() => initial.others.map((o) => ({ key: crypto.randomUUID(), name: o.name, amount: formatAmountInput(o.amount) })))
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const ssoValue = parseAmount(ssoText)
  const fundValue = parseAmount(fundText[unit].replace('%', ''))
  const fundOk = fundValue !== null && fundValue > 0 && (unit === 'baht' || fundValue <= MAX_FUND_PERCENT)

  // ส่วนที่กรอกครบแล้ว: ใช้ทั้งแสดงยอดระหว่างกรอกและบันทึก
  const value: Deductions = {
    sso: !sso ? null : ssoHow === 'auto' ? 'auto' : ssoValue || null,
    fund: fund && fundOk ? { unit, value: fundValue } : null,
    others: others.flatMap((o) => {
      const amount = parseAmount(o.amount)
      return o.name.trim() && amount ? [{ name: o.name.trim(), amount }] : []
    }),
  }
  const deducted = deductionRows(value, wages, year).reduce((sum, r) => sum + r.amount, 0)
  const names = new Set(others.map((o) => o.name.trim()))
  const canAdd = others.length < MAX_OTHERS

  const edit = (key: string, patch: Partial<Row>) => setOthers((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x)))
  const add = (name: string) => setOthers((xs) => [...xs, { key: crypto.randomUUID(), name, amount: '' }])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: string[] = []
    if (sso && value.sso === null) errs.push('ประกันสังคม: ใส่ตัวเลขจากสลิป')
    if (fund && !fundOk) errs.push(unit === 'percent' ? `กองทุน: ใส่เปอร์เซ็นต์มากกว่า 0 ไม่เกิน ${MAX_FUND_PERCENT}` : 'กองทุน: ใส่จำนวนเงินเป็นตัวเลข')
    others.forEach((o, i) => {
      const name = o.name.trim()
      if (!name && !o.amount.trim()) return // แถวว่าง ข้ามไป
      if (!name) errs.push(`รายการอื่นที่ ${i + 1}: ใส่ชื่อรายการ`)
      if (!parseAmount(o.amount)) errs.push(`${name || `รายการอื่นที่ ${i + 1}`}: ใส่จำนวนเงินมากกว่า 0`)
    })
    setErrors(errs)
    if (errs.length > 0) return
    setSaving(true)
    try {
      await onSave(value)
    } catch (err) {
      setErrors([err instanceof NetworkError ? 'ต้องต่อเน็ตก่อนจึงจะบันทึกรายการหักได้' : 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'])
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} onInput={() => setErrors([])} noValidate className="flex flex-1 flex-col gap-4 tabular-nums">
      <Section
        title="ประกันสังคม"
        on={sso}
        onToggle={setSso}
        switchLabel="หักประกันสังคม"
        amount={ssoHow === 'auto' ? autoSso(wages, year) : (ssoValue ?? 0)}
        cycleNote={daily && ssoHow === 'auto'}
        offHint={`5% ของค่าจ้าง สูงสุด ${formatAmount(ssoMax(year))} บาท`}
      >
        <div className="flex">
          <ChoiceButtons
            label="คิดประกันสังคมแบบ"
            value={ssoHow}
            onChange={setSsoHow}
            options={[
              { value: 'auto', label: 'ให้แอปคิด' },
              { value: 'slip', label: 'ใส่ตามสลิป' },
            ]}
          />
        </div>
        {ssoHow === 'auto' ? (
          <p className="text-[15px] text-ink-muted">
            5% ของ{wageWord} สูงสุด {formatAmount(ssoMax(year))} บาท ไม่รวม OT
          </p>
        ) : (
          <label className="flex items-center gap-3">
            <input
              aria-label="ประกันสังคมต่อเดือน (บาท)"
              inputMode="decimal"
              autoComplete="off"
              placeholder="ตามสลิป"
              value={ssoText}
              onChange={(e) => setSsoText(e.target.value)}
              className={`${INPUT} flex-1 px-[18px] text-xl font-semibold`}
            />
            บาท
          </label>
        )}
      </Section>

      <Section
        title="กองทุนสำรองเลี้ยงชีพ"
        on={fund}
        onToggle={setFund}
        switchLabel="หักกองทุนสำรองเลี้ยงชีพ"
        amount={fundOk ? fundAmount({ unit, value: fundValue }, wages) : 0}
        cycleNote={daily && unit === 'percent'}
        offHint="เปิดถ้าบริษัทหักให้"
      >
        <div className="flex items-center gap-2">
          <input
            aria-label={`หักกองทุน (${unit === 'percent' ? 'เปอร์เซ็นต์' : 'บาท'})`}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={fundText[unit]}
            onChange={(e) => setFundText({ ...fundText, [unit]: e.target.value })}
            className={`${INPUT} w-full flex-1 px-[18px] text-xl font-semibold`}
          />
          <div className="flex w-36 shrink-0">
            <ChoiceButtons<Unit>
              label="หน่วย"
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'percent', label: '%' },
                { value: 'baht', label: 'บาท' },
              ]}
            />
          </div>
        </div>
        <p className="text-[15px] text-ink-muted">
          {unit === 'baht' ? 'เท่ากันทุกเดือน' : `คิดจาก${wageWord}`} ไม่รวมส่วนที่บริษัทสมทบ
        </p>
      </Section>

      <Card className="flex flex-col gap-3 rounded-[24px] px-[18px] pt-3.5 pb-4">
        <div>
          <h2 className="text-lg leading-snug font-semibold">รายการอื่น</h2>
          <p className="text-[15px] text-ink-muted">บาทต่อเดือน ตามสลิป</p>
        </div>
        {others.map((o, i) => (
          <div key={o.key} className="flex items-center gap-2">
            <input
              aria-label={`ชื่อรายการที่ ${i + 1}`}
              placeholder="ชื่อรายการ"
              maxLength={60}
              value={o.name}
              onChange={(e) => edit(o.key, { name: e.target.value })}
              className={`${INPUT} flex-1 px-3.5 text-base font-semibold`}
            />
            <input
              aria-label={`จำนวนเงินของ ${o.name || `รายการที่ ${i + 1}`} (บาท)`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={o.amount}
              onChange={(e) => edit(o.key, { amount: e.target.value })}
              className={`${INPUT} w-24 shrink-0 px-3 text-right text-lg font-semibold`}
            />
            <IconButton label={`ลบ ${o.name || `รายการที่ ${i + 1}`}`} onClick={() => setOthers((xs) => xs.filter((x) => x.key !== o.key))}>
              <IconClose />
            </IconButton>
          </div>
        ))}
        {canAdd && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.filter((n) => !names.has(n)).map((n) => (
              <button key={n} type="button" onClick={() => add(n)} className="btn-tap h-[46px] rounded-full px-4">
                + {n}
              </button>
            ))}
            <button type="button" onClick={() => add('')} className="btn-tap h-[46px] rounded-full px-4">
              + ตั้งชื่อเอง
            </button>
          </div>
        )}
      </Card>

      <div className="sticky bottom-0 -mx-[18px] mt-auto flex flex-col gap-2 bg-paper px-[18px] pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {errors.length > 0 && (
          <ul role="alert" className="list-disc rounded-2xl border border-danger-line bg-danger-tint py-3 pr-4 pl-8 text-[15px] text-danger">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <p role="status" className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span>
            หัก <b>{hidden ? MASK : formatAmount(deducted)}</b>
          </span>
          <span>
            เงินเข้ารอบนี้ <b className="text-xl">{hidden ? MASK : formatBaht(Math.max(0, s.total - deducted))}</b>
          </span>
        </p>
        <PrimaryButton type="submit" disabled={saving} aria-busy={saving}>
          {saving ? 'กำลังบันทึก…' : 'บันทึก'}
        </PrimaryButton>
      </div>
    </form>
  )
}

type SectionProps = {
  title: string
  switchLabel: string
  on: boolean
  onToggle: (on: boolean) => void
  amount: number
  cycleNote: boolean // รายวัน: ยอดขึ้นตามวันที่ทำ
  offHint: string
  children: ReactNode
}

function Section({ title, switchLabel, on, onToggle, amount, cycleNote, offHint, children }: SectionProps) {
  return (
    <Card className="flex flex-col gap-3 rounded-[24px] px-[18px] pt-3.5 pb-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-semibold">{title}</h2>
          {on ? (
            <p>
              <b>{formatAmount(amount)} บาท</b> {cycleNote ? 'ถึงวันนี้' : 'ต่อเดือน'}
            </p>
          ) : (
            <p className="text-[15px] text-ink-muted">{offHint}</p>
          )}
        </div>
        <Switch label={switchLabel} checked={on} onChange={onToggle} />
      </div>
      {on && children}
    </Card>
  )
}
