import { useState } from 'react'
import { useNotices, useTests } from '../lib/data'
import { formatDay, monthOf, today } from '../lib/format'
import { MonthGrid } from './MonthGrid'
import { Empty, List, Tag } from './ui'

const looks = {
  holiday: { className: 'bg-tick-wash text-tick font-bold', symbol: 'H', name: 'Holiday', tone: 'good' },
  test: { className: 'bg-margin-wash text-margin font-bold', symbol: 'T', name: 'Test', tone: 'bad' },
  timing: { className: 'bg-wait-wash text-wait font-bold', symbol: '!', name: 'Timing change', tone: 'wait' },
  general: { className: 'bg-wash text-pen-dark font-bold', symbol: '•', name: 'Event', tone: 'info' },
} as const
type Kind = keyof typeof looks

/** Dated notices and tests together. `batches` limits it to some batches; empty means all. */
export function Calendar({ batches = [] }: { batches?: string[] }) {
  const notices = useNotices(), tests = useTests()
  const [month, setMonth] = useState(monthOf(today()))
  const wanted = (id: string | null) => id === null || batches.length === 0 || batches.includes(id)
  const events = [
    ...(notices.data ?? []).filter((n) => n.starts_on && wanted(n.batch_id))
      .map((n) => ({ id: n.id, kind: n.kind as Kind, title: n.title, from: n.starts_on!, to: n.ends_on ?? n.starts_on! })),
    ...(tests.data ?? []).filter((t) => wanted(t.batch_id))
      .map((t) => ({ id: t.id, kind: 'test' as Kind, title: `${t.subject}: ${t.title}`, from: t.held_on, to: t.held_on })),
  ].sort((a, b) => a.from.localeCompare(b.from))
  const upcoming = events.filter((e) => e.to >= today()).slice(0, 8)
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <MonthGrid month={month} onMonth={setMonth} mark={(d) => {
        const on = events.filter((e) => e.from <= d && d <= e.to)
        if (on.length) return { ...looks[on[0].kind], label: on.map((e) => `${looks[e.kind].name}: ${e.title}`).join(', ') }
        return d === today() ? { className: 'font-bold ring-2 ring-pen', label: 'Today' } : null
      }} />
      <div className="space-y-2">
        <h3 className="text-lg">Coming up</h3>
        {upcoming.length === 0 ? <Empty>No holidays, tests or changes coming up.</Empty> : (
          <List>{upcoming.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-3 p-3">
              <div className="min-w-0"><p className="font-semibold">{e.title}</p>
                <p className="text-base text-soft">{formatDay(e.from)}{e.to !== e.from && ` to ${formatDay(e.to)}`}</p></div>
              <Tag tone={looks[e.kind].tone}>{looks[e.kind].name}</Tag>
            </li>
          ))}</List>
        )}
      </div>
    </div>
  )
}
