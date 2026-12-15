import { useId, useState, type FormEvent } from 'react'
import { NetworkError } from '../../data/errors'
import { Card, PrimaryButton } from '../../components/ui'
import { AGE_MAX, AGE_MIN, NAME_MAX, ageFromBirthYear, birthYearFromAge, cleanName, parseAge } from '../../domain/person'

export type NameAgeValue = { displayName: string; birthYear: number | null }

type Props = {
  initial?: { displayName?: string | null; birthYear?: number | null }
  submitLabel: string
  onSubmit: (v: NameAgeValue) => Promise<void> | void
}

/** ชื่อที่อยากให้เรียก (บังคับ) + อายุ (ไม่บังคับ) · ใช้ตอนสมัครและในตั้งค่า */
export default function NameAgeForm({ initial, submitLabel, onSubmit }: Props) {
  const ids = useId()
  const [name, setName] = useState(initial?.displayName ?? '')
  const [age, setAge] = useState(initial?.birthYear ? String(ageFromBirthYear(initial.birthYear)) : '')
  const [errors, setErrors] = useState<{ name?: string; age?: string; save?: string }>({})
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const displayName = cleanName(name)
    const parsedAge = parseAge(age)
    const errs: typeof errors = {}
    if (!displayName) errs.name = `ใส่ชื่อ 1–${NAME_MAX} ตัวอักษร`
    if (parsedAge === undefined) errs.age = `ใส่อายุ ${AGE_MIN}–${AGE_MAX} ปี หรือเว้นว่างไว้`
    setErrors(errs)
    if (!displayName || parsedAge === undefined) return
    setSaving(true)
    try {
      await onSubmit({ displayName, birthYear: parsedAge === null ? null : birthYearFromAge(parsedAge) })
    } catch (err) {
      setErrors({ save: err instanceof NetworkError ? 'ต้องต่อเน็ตก่อนจึงจะบันทึกได้' : 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง' })
      setSaving(false)
    }
  }

  const field =
    'h-13 rounded-[14px] border-[1.5px] bg-card px-4 text-[17px] outline-none placeholder:text-placeholder focus:border-sage-600 focus:ring-2 focus:ring-sage-600/30'

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Card className="flex flex-col gap-2 px-4 py-4">
        <label htmlFor={`${ids}-name`} className="font-semibold">
          ชื่อที่อยากให้เรียก <span className="text-danger">*</span>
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
          aria-describedby={`${ids}-name-hint`}
          className={`${field} ${errors.name ? 'border-danger' : 'border-field-line'}`}
        />
        <p id={`${ids}-name-hint`} className={`text-[13px] ${errors.name ? 'text-danger' : 'text-ink-muted'}`}>
          {errors.name ?? 'ใช้ทักทายในแอป เปลี่ยนได้ทีหลังในตั้งค่า'}
        </p>
      </Card>

      <Card className="flex flex-col gap-2 px-4 py-4">
        <label htmlFor={`${ids}-age`} className="font-semibold">
          อายุ <span className="text-sm font-normal text-ink-muted">(ไม่บังคับ)</span>
        </label>
        <div className="flex items-center gap-3">
          <input
            id={`${ids}-age`}
            inputMode="numeric"
            autoComplete="off"
            maxLength={2}
            placeholder="เช่น 28"
            value={age}
            onChange={(e) => {
              setAge(e.target.value)
              setErrors((x) => ({ ...x, age: undefined }))
            }}
            aria-invalid={!!errors.age}
            aria-describedby={`${ids}-age-hint`}
            className={`${field} w-28 text-center font-semibold ${errors.age ? 'border-danger' : 'border-field-line'}`}
          />
          <span className="text-[17px] text-ink-soft">ปี</span>
        </div>
        <p id={`${ids}-age-hint`} className={`text-[13px] ${errors.age ? 'text-danger' : 'text-ink-muted'}`}>
          {errors.age ?? 'ใช้ดูภาพรวมว่าผู้ใช้อายุเท่าไหร่ เก็บในบัญชีของคุณเท่านั้น คนอื่นไม่เห็น'}
        </p>
      </Card>

      {errors.save && (
        <p role="alert" className="rounded-2xl border border-danger-line bg-danger-tint px-4 py-3 text-sm text-danger">
          {errors.save}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 bg-paper/95 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        <PrimaryButton type="submit" disabled={saving} aria-busy={saving}>
          {saving ? 'กำลังบันทึก…' : submitLabel}
        </PrimaryButton>
      </div>
    </form>
  )
}
