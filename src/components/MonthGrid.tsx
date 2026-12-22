import type { ReactNode } from 'react'
import { addDays, addMonths, formatMonth, weekday, WEEKDAYS } from '../lib/format'
import { Button } from './ui'

export type DayMark = { className: string; label: string; symbol?: string }

/** One month as a calendar. `mark` says how to show a day; the symbol keeps it readable without colour. */
export function MonthGrid({ month, onMonth, mark, children }: {
  month: string; onMonth: (m: string) => void; mark: (date: string) => DayMark | null; children?: ReactNode
}) {
  const next = addMonths(month, 1)
  const days: string[] = []
  for (let d = month; d < next; d = addDays(d, 1)) days.push(d)
  return (
    <div className="rounded-lg border border-rule bg-sheet p-3">
      <div className="mb-2 flex items-center justify-between">
        <Button kind="quiet" aria-label="Previous month" onClick={() => onMonth(addMonths(month, -1))}>‹</Button>
        <h3 aria-live="polite" className="text-lg">{formatMonth(month)}</h3>
        <Button kind="quiet" aria-label="Next month" onClick={() => onMonth(next)}>›</Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-base">
        {WEEKDAYS.map((w) => <span key={w} className="text-soft"><abbr title={w} className="no-underline">{w.slice(0, 1)}</abbr></span>)}
        {days.map((d, i) => {
          const m = mark(d)
          return (
            <span key={d} title={m?.label} style={i === 0 ? { gridColumnStart: weekday(d) + 1 } : undefined}
              className={`flex h-11 flex-col items-center justify-center rounded leading-none ${m?.className ?? 'text-soft'}`}>
              {Number(d.slice(8))}
              {m && <><span aria-hidden className="mt-0.5 text-sm">{m.symbol}</span><span className="sr-only">: {m.label}</span></>}
            </span>
          )
        })}
      </div>
      {children}
    </div>
  )
}
