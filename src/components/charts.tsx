import { useEffect, useRef, useState } from 'react'
import { formatDate, formatMonth, formatShortMonth, rupees } from '../lib/format'

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    watch.observe(ref.current!)
    return () => watch.disconnect()
  }, [])
  return [ref, width] as const
}

export type ScorePoint = { id: string; label: string; date: string; percent: number; detail: string }

/** One subject's test scores over time, as a percentage of the maximum marks. */
export function ScoreChart({ points, subject }: { points: ScorePoint[]; subject: string }) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState<number | null>(null)
  const height = 200, left = 40, right = 24, top = 24, bottom = 28
  const x = (i: number) => points.length === 1 ? (left + width - right) / 2 : left + (i * (width - left - right)) / (points.length - 1)
  const y = (p: number) => top + (1 - p / 100) * (height - top - bottom)
  const shown = active === null ? null : points[active]
  const last = points.length - 1
  const pick = (clientX: number, box: DOMRect) => {
    const px = clientX - box.left
    setActive(points.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0))
  }
  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={height} role="img" className="block touch-pan-y"
          aria-label={`${subject} scores over time. The same scores are in the list below.`}
          onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setActive(null)}>
          {[0, 50, 100].map((p) => (
            <g key={p}>
              <line x1={left} x2={width - right} y1={y(p)} y2={y(p)} stroke="var(--color-rule)" />
              <text x={left - 8} y={y(p) + 4} textAnchor="end" fontSize="13" fill="var(--color-soft)">{p}%</text>
            </g>
          ))}
          {shown && <line x1={x(active!)} x2={x(active!)} y1={top} y2={height - bottom} stroke="var(--color-soft)" />}
          <polyline points={points.map((p, i) => `${x(i)},${y(p.percent)}`).join(' ')}
            fill="none" stroke="var(--color-pen)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => (
            <circle key={p.id} cx={x(i)} cy={y(p.percent)} r={i === active ? 7 : 5} fill="var(--color-pen)" stroke="var(--color-sheet)" strokeWidth="2" />
          ))}
          <text x={x(last)} y={y(points[last].percent) - 12} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--color-ink)">
            {points[last].percent}%
          </text>
          {[...new Set([0, last])].map((i) => (
            <text key={i} x={x(i)} y={height - 6} fontSize="13" fill="var(--color-soft)"
              textAnchor={points.length === 1 ? 'middle' : i === 0 ? 'start' : 'end'}>{formatDate(points[i].date)}</text>
          ))}
        </svg>
      )}
      {shown && (
        <div className="pointer-events-none absolute top-0 z-10 w-44 rounded-md border border-rule bg-sheet px-3 py-2 text-base shadow-md"
          style={{ left: Math.min(Math.max(x(active!) - 88, 0), Math.max(width - 176, 0)) }}>
          <p className="font-bold">{shown.detail}</p>
          <p className="text-soft">{shown.label}, {formatDate(shown.date)}</p>
        </div>
      )}
    </div>
  )
}

export type FeeMonth = { month: string; billed: number; paid: number }

/** For each month, how much of the fees billed has been paid. */
export function FeesChart({ months }: { months: FeeMonth[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(...months.map((m) => m.billed), 1)
  const shown = active === null ? null : months[active]
  return (
    <div>
      <div className="mb-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-base text-soft">
        <div className="flex gap-4">
          <span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-pen" />Paid</span>
          <span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-[#b9ccf3]" />Not paid yet</span>
        </div>
        <p aria-live="polite" className="min-h-6">
          {shown && <><b className="text-ink">{rupees(shown.paid)}</b> of {rupees(shown.billed)} for {formatMonth(shown.month)}</>}
        </p>
      </div>
      <div className="flex border-b border-[#8a97ae]" onPointerLeave={() => setActive(null)}>
        {months.map((m, i) => (
          <button key={m.month} type="button" onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
            aria-label={`${formatMonth(m.month)}: ${rupees(m.paid)} paid of ${rupees(m.billed)}`}
            className="flex h-40 flex-1 flex-col items-center justify-end">
            <span className={`flex w-6 flex-col justify-end gap-0.5 ${active === null || active === i ? '' : 'opacity-50'}`} style={{ height: `${(100 * m.billed) / max}%` }}>
              {m.billed > m.paid && <span className="rounded-t bg-[#b9ccf3]" style={{ flexGrow: m.billed - m.paid, flexBasis: 0 }} />}
              {m.paid > 0 && <span className={`bg-pen ${m.billed > m.paid ? '' : 'rounded-t'}`} style={{ flexGrow: m.paid, flexBasis: 0 }} />}
            </span>
          </button>
        ))}
      </div>
      <div className="flex text-base text-soft" aria-hidden>
        {months.map((m) => <span key={m.month} className="flex-1 pt-1 text-center">{formatShortMonth(m.month)}</span>)}
      </div>
      <details className="mt-3 text-base">
        <summary className="text-pen">Show the numbers</summary>
        <table className="mt-2 w-full tabular-nums">
          <thead><tr className="text-soft"><th className="text-left font-normal">Month</th><th className="text-right font-normal">Billed</th><th className="text-right font-normal">Paid</th></tr></thead>
          <tbody>{months.map((m) => (
            <tr key={m.month} className="border-t border-rule"><td className="py-1">{formatMonth(m.month)}</td><td className="text-right">{rupees(m.billed)}</td><td className="text-right">{rupees(m.paid)}</td></tr>
          ))}</tbody>
        </table>
      </details>
    </div>
  )
}
