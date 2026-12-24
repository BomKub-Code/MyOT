import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { IconCheck, IconChevronRight, IconClose, IconWallet } from '../../components/icons'
import Sheet from '../../components/Sheet'
import { PrimaryButton, Spinner } from '../../components/ui'
import { NetworkError } from '../../data/errors'
import { useDataActions } from '../../data/queries'
import { actualPayOf, lineDiff, parseSlip, payDiff, setActualPay, slipLines, type SlipLine } from '../../domain/actualPay'
import { formatDayMonth, formatMonthYear, MONTHS_SHORT } from '../../domain/dates'
import { formatAmountInput, parseAmount } from '../../domain/number'
import { formatAmount, formatDuration, inRange, type CycleSummary, type PayCycle } from '../../domain/pay'
import type { RateKey } from '../../domain/rates'
import type { OtEntry, PayRecord, Profile } from '../../domain/types'
import { MASK, useHideAmounts } from '../../lib/useHideAmounts'
import { useSlipLater } from '../../lib/useSlipLater'

type Props = {
  profile: Profile
  cycle: PayCycle
  summary: CycleSummary
  entries: OtEntry[]
  /** ask = การ์ดถาม (ยังไม่ตอบ) · row = แถวเล็กใต้การ์ดเงิน (ตอบแล้ว หรือกดไว้ทีหลัง) */
  part: 'ask' | 'row'
}

const saveError = (e: unknown) => (e instanceof NetworkError ? 'ต้องต่อเน็ตก่อนจึงจะบันทึกได้' : 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง')

/** เงินเข้าแล้ว ตรงกับที่แอปคิดไหม · การ์ดเบากว่า "วันนี้" เพราะทำรอบละครั้ง */
export default function PayCheck({ profile, cycle, summary, entries, part }: Props) {
  const { hidden } = useHideAmounts()
  const { updateProfile } = useDataActions()
  const [later, setLater] = useSlipLater(cycle.start)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const record = actualPayOf(profile, cycle)
  const estimate = Math.round(summary.net * 100) / 100
  const money = (n: number) => (hidden ? MASK : formatAmount(n))
  const month = MONTHS_SHORT[cycle.month - 1]

  const match = async () => {
    setSaving(true)
    setError(null)
    try {
      await updateProfile((p) => setActualPay(p, cycle, { total: estimate }))
    } catch (e) {
      setError(saveError(e))
      setSaving(false)
    }
  }

  const diff = record ? payDiff(record.total, estimate) : 0
  const chip = diff === 0 ? 'ตรง' : hidden ? (diff < 0 ? 'ขาด' : 'เกิน') : `${diff < 0 ? '−' : '+'}${formatAmount(Math.abs(diff))}`

  return (
    <>
      {part === 'ask' && record === null && !later && (
        <section aria-label="เช็คเงินเข้า" className="flex flex-col gap-3 rounded-[20px] border border-line bg-card py-3.5 pr-3.5 pl-4">
          <div className="flex items-center gap-3">
            <Badge>
              <IconWallet />
            </Badge>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold">เงินรอบ {month} เข้าแล้ว</h2>
              <p className="text-sm text-ink-muted">
                ตรงกับ <b className="text-ink">{money(estimate)}</b> บาท ไหม
              </p>
            </div>
            <button type="button" aria-label="ไว้ทีหลัง" onClick={() => setLater()} className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted">
              <IconClose size={18} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={match} disabled={saving} className="h-11 rounded-xl bg-fill font-bold disabled:opacity-70">
              {saving ? 'กำลังบันทึก…' : 'ตรง'}
            </button>
            <button type="button" onClick={() => setOpen(true)} disabled={saving} className="btn-tap h-11 rounded-xl text-base font-semibold">
              ไม่ตรง
            </button>
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          )}
        </section>
      )}
      {part === 'row' && (record !== null || later) && (
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-[60px] w-full items-center gap-3 rounded-[20px] border border-line bg-card px-3.5 py-2.5 text-left">
          <Badge>{record ? <IconCheck size={20} /> : <IconWallet />}</Badge>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">{record ? `สลิป รอบ ${month}` : `เช็คสลิป รอบ ${month}`}</span>
            <span className="block text-sm text-ink-muted">{record ? `เข้าจริง ${money(record.total)} จาก ${money(estimate)}` : 'ยังไม่ได้เช็ค'}</span>
          </span>
          {record && <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-bold ${diff === 0 ? 'bg-fill' : 'bg-act/25'}`}>{chip}</span>}
          <IconChevronRight size={18} className="shrink-0 text-ink-muted" />
        </button>
      )}
      {open && <PaySheet cycle={cycle} summary={summary} entries={entries} record={record} onClose={() => setOpen(false)} />}
    </>
  )
}

function Badge({ children }: { children: ReactNode }) {
  return <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-paper">{children}</span>
}

const inputClass = 'border-[1.5px] bg-card font-bold outline-none placeholder:font-normal placeholder:text-placeholder focus:border-brand-700 focus:ring-2 focus:ring-brand-600/30'

function PaySheet({ cycle, summary, entries, record, onClose }: { cycle: PayCycle; summary: CycleSummary; entries: OtEntry[]; record: PayRecord | null; onClose: () => void }) {
  const id = useId()
  const { hidden } = useHideAmounts()
  const { updateProfile } = useDataActions()
  const estimate = Math.round(summary.net * 100) / 100
  const [text, setText] = useState(record ? formatAmountInput(record.total) : '')
  const [typed, setTyped] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(record?.lines ?? {}).map(([k, v]) => [k, String(Math.round(v * 100) / 100)])),
  )
  const [openId, setOpenId] = useState<string | null>(null)
  const [allRates, setAllRates] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const money = (n: number) => (hidden ? MASK : formatAmount(n))

  const checked = slipLines(summary).map((line) => {
    const input = typed[line.id] ?? ''
    const slip = input.trim() === '' ? null : parseSlip(line, input)
    return { line, input, slip, bad: input.trim() !== '' && slip === null, diff: slip === null ? 0 : lineDiff(line, slip) }
  })
  // เรทที่ไม่มีชั่วโมงและยังไม่ได้กรอก ซ่อนไว้หลังลิงก์
  const unused = (c: (typeof checked)[number]) => c.line.unit === 'hours' && c.line.expected === 0 && c.input === ''
  const shown = allRates ? checked : checked.filter((c) => !unused(c))

  const value = parseAmount(text)
  const gap = value === null ? 0 : payDiff(value, estimate)
  const found = checked.reduce((a, c) => a + c.diff, 0)
  const foundPart = gap !== 0 && Math.sign(found) === Math.sign(gap) ? Math.min(1, found / gap) : 0
  const rest = payDiff(gap, found)

  const save = async (next: PayRecord | null, close: () => void) => {
    setSaving(true)
    setError(null)
    try {
      await updateProfile((p) => setActualPay(p, cycle, next))
      close()
    } catch (e) {
      setError(saveError(e))
      setSaving(false)
    }
  }
  const submit = (close: () => void) => (e: FormEvent) => {
    e.preventDefault()
    if (value === null) return setError('ใส่เงินที่เข้าจริงเป็นตัวเลข')
    const bad = checked.find((c) => c.bad)
    if (bad) {
      setOpenId(bad.line.id)
      return setError(`${bad.line.name}: ใส่เป็นตัวเลข`)
    }
    const filled = Object.fromEntries(checked.flatMap((c) => (c.slip === null ? [] : [[c.line.id, c.slip]])))
    void save({ total: value, ...(Object.keys(filled).length > 0 ? { lines: filled } : {}) }, close)
  }

  /** บรรทัดรองของรายการ: ที่มาของยอด หรือส่วนที่ต่างจากสลิป */
  const subText = (line: SlipLine, slip: number | null, bad: boolean, d: number) => {
    if (bad) return 'ใส่เป็นตัวเลข'
    if (slip === null || d === 0) return hidden && line.unit === 'hours' ? line.note.split(' × ')[0] : line.note
    const said = line.unit === 'hours' ? `สลิปมี ${formatDuration(slip)}` : `สลิป ${money(slip)}`
    return `${said} · ${d < 0 ? 'ขาด' : 'เกิน'} ${money(Math.abs(d))} บาท`
  }
  const daysOf = (rate: RateKey) =>
    entries
      .filter((e) => inRange(e.workDate, cycle.start, cycle.end) && e.status !== 'leave' && (e[rate] ?? 0) > 0)
      .sort((a, b) => a.workDate.localeCompare(b.workDate))

  return (
    <Sheet label="เทียบกับสลิป" onClose={onClose}>
      {(close) => (
        <form noValidate className="flex flex-col gap-3.5" onSubmit={submit(close)} onInput={() => setError(null)}>
          <div className="-mt-2 flex items-center gap-2">
            <h2 className="min-w-0 flex-1 text-[19px] font-bold">สลิปรอบ{formatMonthYear(cycle.year, cycle.month).split(' ')[0]}</h2>
            <button type="button" aria-label="ปิด" onClick={() => close()} className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted">
              <IconClose />
            </button>
          </div>

          <div className="flex flex-col gap-2.5 rounded-[18px] bg-paper px-4 py-3.5">
            <div className="grid grid-cols-2 items-end gap-3">
              <div>
                <p className="text-[13px] text-ink-muted">แอปคิด</p>
                <p className="text-[26px] leading-[46px] font-bold break-words">{money(estimate)}</p>
              </div>
              <div>
                <label htmlFor={id} className="text-[13px] text-ink-muted">
                  เข้าจริง
                </label>
                <input
                  id={id}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="ดูจากสลิป"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className={`${inputClass} block h-[46px] w-full rounded-xl border-icon px-3 text-[22px] placeholder:text-base`}
                />
              </div>
            </div>
            {value !== null && (
              <div aria-live="polite" className="flex flex-col gap-1.5 border-t border-line-strong pt-2.5">
                {gap === 0 ? (
                  <p className="font-bold">ตรงกับที่แอปคิด</p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[15px]">
                      <b>
                        {gap < 0 ? 'ขาด' : 'เกิน'} {money(Math.abs(gap))} บาท
                      </b>
                      <span className="text-ink-3">{rest === 0 ? 'หาเจอครบแล้ว' : `หาเจอแล้ว ${money(Math.abs(found))}`}</span>
                    </div>
                    <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-card">
                      <div className="h-full rounded-full bg-act transition-[width]" style={{ width: `${foundPart * 100}%` }} />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-[15px] font-bold">ต่างตรงไหน</h3>
            <p className="text-sm text-ink-muted">แตะรายการที่สลิปไม่เหมือน</p>
          </div>
          <ul className="-mt-2">
            {shown.map(({ line, input, slip, bad, diff }) => {
              const expanded = openId === line.id
              const days = expanded && line.unit === 'hours' ? daysOf(line.id as RateKey) : []
              return (
                <li key={line.id} className="border-b border-divider">
                  <button type="button" aria-expanded={expanded} onClick={() => setOpenId(expanded ? null : line.id)} className="flex min-h-14 w-full items-center gap-2.5 py-1.5 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold break-words">{line.name}</span>
                      <span className={`block text-[13px] ${bad ? 'text-danger' : diff !== 0 ? 'w-fit rounded-md bg-act/25 px-1.5 font-semibold' : 'text-ink-muted'}`}>
                        {subText(line, slip, bad, diff)}
                      </span>
                    </span>
                    <b className="shrink-0">{money(line.amount)}</b>
                    <IconChevronRight size={16} className={`shrink-0 text-ink-muted transition-transform ${expanded ? 'rotate-90' : ''}`} />
                  </button>
                  {expanded && (
                    <div className="animate-rise-in flex flex-col gap-2 pb-3">
                      <label className="flex items-center gap-2.5 text-sm text-ink-3">
                        <span className="flex-1">{line.unit === 'hours' ? 'ในสลิปมีกี่ชั่วโมง' : line.amount < 0 ? 'ในสลิปหักกี่บาท' : 'ในสลิปได้กี่บาท'}</span>
                        <input
                          autoFocus
                          aria-invalid={bad}
                          inputMode="decimal"
                          autoComplete="off"
                          value={input}
                          onChange={(e) => setTyped({ ...typed, [line.id]: e.target.value })}
                          className={`${inputClass} h-11 w-[110px] shrink-0 rounded-xl text-center text-lg text-ink ${bad ? 'border-danger' : 'border-brand-600'}`}
                        />
                      </label>
                      {days.length > 0 && (
                        <ul aria-label={`${line.name} รายวัน`} className="rounded-xl bg-paper px-3 py-1">
                          {days.map((e) => (
                            <li key={e.workDate} className="flex min-h-8 items-center justify-between gap-3 text-sm">
                              <span>{formatDayMonth(e.workDate)}</span>
                              <b className="font-semibold">{formatDuration(e[line.id as RateKey] ?? 0)}</b>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {!allRates && checked.some(unused) && (
            <button type="button" onClick={() => setAllRates(true)} className="-mt-2 min-h-11 self-start text-[15px] font-semibold underline underline-offset-4">
              สลิปมี OT เรทอื่น
            </button>
          )}
          {record !== null && (
            <button type="button" disabled={saving} onClick={() => void save(null, close)} className="min-h-11 shrink-0 font-semibold text-danger">
              ลบยอดของรอบนี้
            </button>
          )}

          {/* ปุ่มบันทึกติดล่างแผ่น เลื่อนรายการอยู่ก็กดได้ */}
          <div className="sticky bottom-[calc(-1*max(1.5rem,env(safe-area-inset-bottom)))] -mx-[18px] -mb-[max(1.5rem,env(safe-area-inset-bottom))] border-t border-divider bg-card px-[18px] pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {error && (
              <p role="alert" className="mb-2 font-medium text-danger">
                {error}
              </p>
            )}
            <PrimaryButton type="submit" disabled={saving || text.trim() === ''} aria-busy={saving}>
              {saving && <Spinner />}
              บันทึก
            </PrimaryButton>
          </div>
        </form>
      )}
    </Sheet>
  )
}
