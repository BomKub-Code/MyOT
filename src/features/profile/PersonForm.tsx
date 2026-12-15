import { useId, useState, type FormEvent } from 'react'
import { PrimaryButton, Segmented, Spinner } from '../../components/ui'
import Select from '../../components/Select'
import { NetworkError } from '../../data/errors'
import { MONTHS_SHORT, parts, todayISO } from '../../domain/dates'
import { AGE_MAX, AGE_MIN, GENDERS, NAME_MAX, ageOf, cleanName, parseBirth, type BirthInput, type Gender } from '../../domain/person'

export type PersonValue = { displayName: string; birthDate: string | null; birthYear: number | null; gender: Gender | null }

type Props = {
  initial?: Partial<{ displayName: string | null; birthDate: string | null; birthYear: number | null; gender: Gender | null }>
  submitLabel: string
  onSubmit: (v: PersonValue) => Promise<void> | void
}

const toNumber = (s: string) => (s === '' ? null : Number(s))

/** ชื่อที่ให้เรียก (บังคับ) + เพศและวันเกิด (ไม่บังคับ) · ใช้ตอนสมัครและในหน้าฉัน */
export default function PersonForm({ initial, submitLabel, onSubmit }: Props) {
  const ids = useId()
  const [name, setName] = useState(initial?.displayName ?? '')
  const [gender, setGender] = useState<Gender | null>(initial?.gender ?? null)
  const [birth, setBirth] = useState<BirthInput>(() => {
    const p = initial?.birthDate ? parts(initial.birthDate) : null
    return { day: p?.day ?? null, month: p?.month ?? null, year: p?.year ?? initial?.birthYear ?? null }
  })
  const [errors, setErrors] = useState<{ name?: string; birth?: string; save?: string }>({})
  const [saving, setSaving] = useState(false)

  const thisYear = parts(todayISO()).year
  const years = Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, i) => thisYear - AGE_MIN - i)
  if (birth.year && !years.includes(birth.year)) years.push(birth.year) // ปีเกิดเดิมนอกช่วงยังแสดงได้
  const parsed = parseBirth(birth)
  const age = 'error' in parsed ? null : ageOf(parsed)
  const set = (patch: Partial<BirthInput>) => {
    setBirth((b) => ({ ...b, ...patch }))
    setErrors((x) => ({ ...x, birth: undefined }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const displayName = cleanName(name)
    const errs: typeof errors = {}
    if (!displayName) errs.name = `ใส่ชื่อ 1–${NAME_MAX} ตัวอักษร`
    if ('error' in parsed) errs.birth = parsed.error
    setErrors(errs)
    if (!displayName || 'error' in parsed) return
    setSaving(true)
    try {
      await onSubmit({ displayName, ...parsed, gender })
    } catch (err) {
      setErrors({ save: err instanceof NetworkError ? 'ต้องต่อเน็ตก่อนจึงจะบันทึกได้' : 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง' })
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${ids}-name`} className="font-semibold">
          ชื่อที่ให้เรียก
        </label>
        <input
          id={`${ids}-name`}
          autoComplete="nickname"
          maxLength={NAME_MAX}
          placeholder="เช่น สมชาย หรือชื่อเล่น"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setErrors((x) => ({ ...x, name: undefined }))
          }}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? `${ids}-name-error` : undefined}
          className={`h-16 w-full rounded-[18px] border-[1.5px] bg-card px-5 text-[22px] font-semibold outline-none placeholder:text-lg placeholder:font-normal placeholder:text-placeholder focus:border-brand-700 focus:ring-2 focus:ring-brand-600/30 ${errors.name ? 'border-danger' : 'border-icon'}`}
        />
        {errors.name && (
          <p id={`${ids}-name-error`} role="alert" className="text-[15px] text-danger">
            {errors.name}
          </p>
        )}
      </div>

      <section aria-labelledby={`${ids}-more`} className="flex flex-col gap-3 rounded-[24px] border border-line bg-card px-[18px] py-4">
        <h2 id={`${ids}-more`} className="font-semibold">
          เล่าเพิ่มได้ <span className="text-[15px] font-normal text-ink-muted">ไม่บังคับ</span>
        </h2>
        <Segmented<Gender | 'none'>
          label="เพศ ไม่บังคับ"
          options={[...GENDERS, { value: 'none', label: 'ไม่ระบุ' }]}
          value={gender ?? 'none'}
          onChange={(v) => setGender(v === 'none' ? null : v)}
        />
        <div role="group" aria-labelledby={`${ids}-birth`} className="flex flex-col gap-1.5">
          <p id={`${ids}-birth`}>วันเกิด</p>
          <div className="grid grid-cols-3 gap-2">
            <Select aria-label="วันที่เกิด" value={birth.day ?? ''} onChange={(e) => set({ day: toNumber(e.target.value) })} className={birth.day ? '' : 'text-ink-muted'}>
              <option value="">วัน</option>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </Select>
            <Select aria-label="เดือนเกิด" value={birth.month ?? ''} onChange={(e) => set({ month: toNumber(e.target.value) })} className={birth.month ? '' : 'text-ink-muted'}>
              <option value="">เดือน</option>
              {MONTHS_SHORT.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </Select>
            <Select aria-label="ปีเกิด พ.ศ." value={birth.year ?? ''} onChange={(e) => set({ year: toNumber(e.target.value) })} className={birth.year ? '' : 'text-ink-muted'}>
              <option value="">พ.ศ.</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y + 543}
                </option>
              ))}
            </Select>
          </div>
          <p role="status" className={`text-[15px] font-semibold empty:hidden ${errors.birth ? 'text-danger' : ''}`}>
            {errors.birth ?? (age !== null ? `อายุ ${age} ปี` : '')}
          </p>
        </div>
        <p className="text-sm text-ink-muted">ใช้ดูภาพรวมผู้ใช้เท่านั้น ผู้ใช้คนอื่นไม่เห็น</p>
      </section>

      {errors.save && (
        <p role="alert" className="rounded-2xl border border-danger-line bg-danger-tint px-4 py-3 text-[15px] text-danger">
          {errors.save}
        </p>
      )}

      <div className="sticky bottom-0 -mx-[18px] mt-auto bg-paper/95 px-[18px] pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur">
        <PrimaryButton type="submit" disabled={saving} aria-busy={saving}>
          {saving && <Spinner />}
          {saving ? 'กำลังบันทึก…' : submitLabel}
        </PrimaryButton>
      </div>
    </form>
  )
}
