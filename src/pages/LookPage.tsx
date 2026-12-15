import PageHead from '../components/PageHead'
import { Card, ChoiceButtons } from '../components/ui'
import { ACCENT_OPTIONS, useAccent, useIsDark, useThemePref, type ThemePref } from '../lib/theme'

/** ฉัน › หน้าตาแอป */
export default function LookPage() {
  const [theme, setTheme] = useThemePref()
  const [accent, setAccent] = useAccent()
  const dark = useIsDark()
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-[18px] pt-[18px] pad:max-w-xl pad:pt-10">
      <PageHead to="/settings" back="กลับไปหน้าฉัน" title="หน้าตาแอป" />
      <Card className="flex flex-col gap-2.5 rounded-[24px] px-[18px] pt-3.5 pb-4">
        <h2 className="font-semibold">สว่างหรือมืด</h2>
        <div className="flex">
          <ChoiceButtons<ThemePref>
            label="สว่างหรือมืด"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'system', label: 'ตามเครื่อง' },
              { value: 'light', label: 'สว่าง' },
              { value: 'dark', label: 'มืด' },
            ]}
          />
        </div>
      </Card>
      <Card className="flex flex-col gap-2.5 rounded-[24px] px-[18px] pt-3.5 pb-4">
        <h2 id="accent-title" className="font-semibold">
          ชุดสี
        </h2>
        <div role="radiogroup" aria-labelledby="accent-title" className="flex flex-col gap-2.5">
          {ACCENT_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={o.value === accent}
              onClick={() => setAccent(o.value)}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] px-4 text-left ${o.value === accent ? 'border-brand-700 bg-brand-50 font-bold' : 'border-icon bg-card'}`}
            >
              <span aria-hidden="true" style={{ background: o.swatch }} className="size-7 rounded-full" />
              <span className="flex-1">{o.label}</span>
              {o.value === accent && <span className="text-sm">ใช้อยู่</span>}
            </button>
          ))}
        </div>
        {dark && <p className="text-sm text-ink-muted">โหมดมืดใช้สีเดียวกันทุกชุด ชุดสีจะเห็นในโหมดสว่าง</p>}
      </Card>
    </main>
  )
}
