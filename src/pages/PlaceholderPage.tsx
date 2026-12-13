type Props = { title: string; feature: string }

/** หน้าชั่วคราวระหว่างสร้างทีละฟีเจอร์ */
export default function PlaceholderPage({ title, feature }: Props) {
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-[26px] leading-snug font-bold">{title}</h1>
      <div className="rounded-[20px] border border-dashed border-[#C9C4B9] bg-card px-5 py-8 text-center text-ink-muted">
        กำลังสร้างใน {feature}
      </div>
    </section>
  )
}
