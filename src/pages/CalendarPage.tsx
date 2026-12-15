import { useSearchParams } from 'react-router'
import { formatYearMonth, parseYearMonth } from '../domain/calendar'
import { parts, todayISO } from '../domain/dates'
import CalendarView from '../features/calendar/CalendarView'
import { withDirection } from '../lib/navDirection'

/** ปฏิทินรายเดือน (?m=2026-12) */
export default function CalendarPage() {
  const t = parts(todayISO())
  const [params, setParams] = useSearchParams()
  const { year, month } = parseYearMonth(params.get('m')) ?? { year: t.year, month: t.month }
  return (
    <div className="mx-auto duo:max-w-xl">
      <CalendarView
        year={year}
        month={month}
        onMonth={(y, m, delta) => withDirection(delta > 0 ? 'forward' : 'back', () => setParams({ m: formatYearMonth(y, m) }, { preventScrollReset: true }))}
        heading="h1"
      />
    </div>
  )
}
