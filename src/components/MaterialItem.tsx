import type { ReactNode } from 'react'
import type { MaterialWithLink } from '../lib/data'
import { dateOfTimestamp, formatDate, formatSize, today } from '../lib/format'
import { Tag } from './ui'

export function MaterialItem({ item: m, where, actions }: { item: MaterialWithLink; where?: string; actions?: ReactNode }) {
  const details = [m.subject, where, m.kind === 'homework' ? null : `Added ${formatDate(dateOfTimestamp(m.created_at))}`].filter(Boolean)
  return (
    <li className="space-y-2 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold wrap-anywhere">{m.title}</p>
          <p className="text-base text-soft">{details.join(', ')}</p>
        </div>
        {m.due_on && <Tag tone={m.due_on < today() ? 'info' : 'wait'}>Due {formatDate(m.due_on)}</Tag>}
      </div>
      {m.description && <p className="whitespace-pre-line wrap-anywhere">{m.description}</p>}
      {(m.href || m.file_path || actions) && (
        <div className="flex flex-wrap items-center gap-x-4">
          {m.href && <a href={m.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold text-pen underline underline-offset-4">
            {m.file_path ? `Open file${m.file_size ? ` (${formatSize(m.file_size)})` : ''}` : 'Open link'}
          </a>}
          {m.file_path && !m.href && <span className="text-margin">This file is missing.</span>}
          {actions}
        </div>
      )}
    </li>
  )
}
