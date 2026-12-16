import { useState } from 'react'
import { Link } from 'react-router'
import { IconChevronLeft, IconChevronRight, IconEye, IconEyeOff } from '../../components/icons'
import { Card } from '../../components/ui'
import { daysBetween, formatDayMonth, formatMonthYear, type ISODate } from '../../domain/dates'
import { formatAmount, formatBaht, formatDuration, type CycleSummary, type PayCycle } from '../../domain/pay'
import type { Profile } from '../../domain/types'
import { useCountUp } from '../../lib/useCountUp'
import { MASK, useHideAmounts } from '../../lib/useHideAmounts'

type Props = {
  profile: Profile
  cycle: PayCycle
  summary: CycleSummary
  holidayHours: number
  holidayPay: number
  payday: { date: ISODate; label: string }
  today: ISODate
  isNew: boolean
  onPrev: (() => void) | null
  onNext: (() => void) | null
  onToday: (() => void) | null // กำลังดูรอบเก่า → กลับมารอบนี้
  onCutoff: () => void
}

/** เงินของรอบ: ยอดเดียวใหญ่ ๆ ที่มากดดูเมื่ออยากรู้ */
export default function MoneyCard({ profile, cycle, summary: s, holidayHours, holidayPay, payday, today, isNew, onPrev, onNext, onToday, onCutoff }: Props) {
  const { hidden, toggle } = useHideAmounts()
  const [open, setOpen] = useState(onToday !== null)
  const { shown, gain } = useCountUp(s.net, cycle.start)
  const money = (n: number) => (hidden ? MASK : n < 0 ? `−${formatAmount(-n)}` : formatAmount(n))
  const cut = s.deductions.length > 0 // รายวันต้นรอบอาจหัก 0 แต่ตั้งไว้แล้ว
  const left = daysBetween(today, cycle.end)
  const length = daysBetween(cycle.start, cycle.end) + 1
  const daily = s.payType === 'daily'
  const otHours = s.hours.hours1 + s.hours.hours15 + s.hours.hours2 + s.hours.hours3 - holidayHours

  return (
    <Card className="rounded-[24px] px-5 py-[18px]">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-medium text-ink-muted">
          {cut
            ? onToday ? `เงินเข้ารอบ ${formatMonthYear(cycle.year, cycle.month)} โดยประมาณ` : 'เงินเข้าประมาณ'
            : `${onToday ? `เงินรอบ ${formatMonthYear(cycle.year, cycle.month)}` : 'เงินรอบนี้'} ก่อนหักภาษี`}
        </h2>
        <button type="button" onClick={toggle} aria-label={hidden ? 'แสดงยอดเงิน' : 'ซ่อนยอดเงิน'} className="btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-full">
          {hidden ? <IconEyeOff /> : <IconEye />}
        </button>
      </div>
      <p className="text-[42px] leading-tight font-bold tracking-tight">
        {hidden ? MASK : formatBaht(shown)}
        <span className="text-lg font-medium tracking-normal"> บาท</span>
      </p>
      {cut && (
        <p className="mt-1 font-medium">
          ก่อนหัก {hidden ? MASK : formatBaht(s.total)} · หัก {hidden ? MASK : formatAmount(s.deducted)}
        </p>
      )}
      {gain > 0 && !hidden && (
        <p className="animate-rise-in mt-1">
          <span className="inline-block rounded-full bg-act px-3 py-0.5 text-base font-bold text-on-act">+{formatAmount(gain)} บาท</span>
        </p>
      )}
      {isNew && <p className="mt-1.5 text-[15px] font-semibold">{daily ? 'ลงวันแรกแล้วค่าแรงจะขึ้นตรงนี้' : 'ตอนนี้มีแค่เงินเดือน ลงแล้วยอดจะขยับ'}</p>}
      <p className="mt-1.5 text-[15px] text-ink-muted">
        เงินเข้า {formatDayMonth(payday.date)} {payday.label}
      </p>

      <div aria-hidden="true" className="mt-3.5 h-2 overflow-hidden rounded-full bg-brand-50">
        <div style={{ width: `${Math.min(100, Math.max(0, ((length - Math.max(0, left)) / length) * 100))}%` }} className="h-full rounded-full bg-brand-700" />
      </div>
      <p className="mt-1.5 flex justify-between gap-2 text-sm text-ink-muted">
        <span>{formatDayMonth(cycle.start)}</span>
        <span>
          ตัดรอบ {formatDayMonth(cycle.end)} {left > 0 ? `อีก ${left} วัน` : left === 0 ? 'วันนี้' : ''}
        </span>
      </p>

      {open && (
        <div className="animate-rise-in mt-3">
          {daily ? <Row label="ค่าแรง" note={`${s.paidDays} วัน`} value={money(s.salary)} /> : <Row label="เงินเดือน" value={money(s.salary)} />}
          {s.leave.amount !== 0 && (
            <Row label={daily ? 'ลาได้เงิน' : 'หักลาไม่ได้เงิน'} note={`${daily ? s.leave.paidDays : s.leave.unpaidDays} วัน`} value={money(s.leave.amount)} />
          )}
          {s.items.map((it) => (
            <Row key={it.id} label={it.name} note={it.perDay ? `${it.days} วัน` : undefined} value={money(it.amount)} />
          ))}
          <Row label="ค่า OT" note={otHours > 0 ? formatDuration(otHours) : undefined} value={money(s.ot.total - holidayPay)} />
          {holidayHours > 0 && <Row label="ทำงานวันหยุด" note={formatDuration(holidayHours)} value={money(holidayPay)} />}
          {cut && (
            <div className="mt-1 mb-2.5 rounded-2xl bg-brand-50 px-3.5 py-0.5">
              {s.deductions.map((d, i) => (
                <div key={i} className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 break-words">{d.name}</span>
                  <b className="shrink-0 font-semibold">{money(-d.amount)}</b>
                </div>
              ))}
            </div>
          )}
          {!onToday && (
            <Link to="/settings/deductions" state={{ from: 'home' }} className="flex min-h-[46px] items-center gap-2 border-t border-divider font-semibold">
              <span className="flex-1">{cut ? 'แก้รายการหัก' : 'ใส่รายการหัก เช่น ประกันสังคม'}</span>
              <IconChevronRight size={18} className="shrink-0 text-ink-muted" />
            </Link>
          )}
          {s.assumedDays > 0 && (
            <p className="mt-1 rounded-[14px] bg-brand-50 px-3.5 py-2.5 text-sm leading-relaxed">
              นับ {s.assumedDays} วันที่ยังไม่ได้ลงเป็นวันทำงานไว้ก่อน ถ้าไม่ได้ไป ให้ลงว่าหยุดหรือลา
            </p>
          )}
          {daily && profile.startedOn && profile.startedOn > cycle.start && profile.startedOn <= cycle.end && (
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              นับค่าแรงให้ตั้งแต่ {formatDayMonth(profile.startedOn)} (วันที่เริ่มใช้แอป) ก่อนหน้านั้นนับเฉพาะวันที่คุณลงเอง
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <button type="button" aria-label="รอบก่อน" disabled={!onPrev} onClick={() => onPrev?.()} className="btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-[14px]">
              <IconChevronLeft />
            </button>
            <button type="button" onClick={onCutoff} className="btn-tap h-[46px] flex-1 rounded-[14px] px-2 text-[15px]">
              เปลี่ยนวันตัดรอบนี้
            </button>
            <button type="button" aria-label="รอบถัดไป" disabled={!onNext} onClick={() => onNext?.()} className="btn-tap flex size-[46px] shrink-0 items-center justify-center rounded-[14px]">
              <IconChevronRight />
            </button>
          </div>
          <p className="mt-2.5 text-[13px] leading-relaxed text-ink-muted">ยอดเป็นการประมาณ อาจต่างจากสลิปเล็กน้อยตามการปัดเศษของบริษัท</p>
        </div>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn-tap mt-3 h-[46px] w-full rounded-[14px] text-base">
        {open ? 'ซ่อนที่มาของเงิน' : 'ดูที่มาของเงินและรอบก่อน'}
      </button>
      {onToday && (
        <button type="button" onClick={onToday} className="mt-2 h-[46px] w-full rounded-[14px] bg-brand-600 font-semibold text-white">
          กลับไปรอบนี้
        </button>
      )}
    </Card>
  )
}

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 border-t border-divider">
      <span className="min-w-0 break-words">
        {label}
        {note && <span className="text-ink-muted"> {note}</span>}
      </span>
      <b className="shrink-0 font-semibold">{value}</b>
    </div>
  )
}
