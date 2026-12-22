import type { ReactNode } from 'react'
import { useBatches, type Batch } from '../lib/data'

export const activeOnly = (b: Batch[] | undefined) => b?.filter((x) => x.active) ?? []

/** `all` is the text for "no batch chosen". Leave it out when a batch is needed. */
export function BatchSelect({ value, onChange, all }: { value: string; onChange: (id: string) => void; all?: string }) {
  const batches = activeOnly(useBatches().data)
  return (
    <select aria-label="Batch" className="field w-auto" value={value} onChange={(e) => onChange(e.target.value)}>
      {all && <option value="">{all}</option>}
      {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
    </select>
  )
}

export const batchOptions = (batches: Batch[] | undefined, current?: string | null): ReactNode =>
  batches?.filter((b) => b.active || b.id === current).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)

export const confirmed = (question: string) => window.confirm(question)
