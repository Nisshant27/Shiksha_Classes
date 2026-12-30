import type { UseQueryResult } from '@tanstack/react-query'
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactElement, type ReactNode, cloneElement } from 'react'
import { Link } from 'react-router'
import { errorText } from '../lib/supabase'

const look = {
  main: 'bg-pen text-white hover:bg-pen-dark disabled:bg-[#8a97ae]',
  plain: 'border border-[#8a97ae] bg-sheet text-ink hover:border-pen hover:text-pen disabled:text-soft',
  sun: 'bg-sun text-pen-dark hover:bg-[#ffd940]',
  quiet: 'text-pen underline-offset-4 hover:underline px-2! disabled:text-soft',
  danger: 'text-margin underline-offset-4 hover:underline px-2! disabled:text-soft',
}
type Look = keyof typeof look
export const buttonClass = (l: Look = 'main') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 font-semibold whitespace-nowrap ${look[l]}`

export const Button = ({ kind = 'main', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: Look }) =>
  <button type="button" {...p} className={`${buttonClass(kind)} ${className}`} />

export const LinkButton = ({ to, kind, children }: { to: string; kind?: Look; children: ReactNode }) =>
  <Link to={to} className={buttonClass(kind)}>{children}</Link>

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactElement<Record<string, unknown>> }) {
  const id = useId()
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block font-semibold">{label}</label>
      {cloneElement(children, {
        id, className: `field ${children.props.className ?? ''}`, 'aria-describedby': hint ? `${id}-hint` : undefined,
      })}
      {hint && <p id={`${id}-hint`} className="mt-1 text-base text-soft">{hint}</p>}
    </div>
  )
}

export const Page = ({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) => (
  <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl text-pen">{title}</h1>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
    {children}
  </div>
)

export const Section = ({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) => (
  <section className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl">{title}</h2>
      {actions}
    </div>
    {children}
  </section>
)

export const Sheet = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <div className={`rounded-lg border border-rule bg-sheet p-4 ${className}`}>{children}</div>

export const List = ({ children }: { children: ReactNode }) =>
  <ul className="divide-y divide-rule rounded-lg border border-rule bg-sheet">{children}</ul>

const tones = {
  good: 'bg-tick-wash text-tick', wait: 'bg-wait-wash text-wait', bad: 'bg-margin-wash text-margin', info: 'bg-wash text-pen-dark',
}
export const Tag = ({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) =>
  <span className={`inline-block rounded px-2 py-0.5 text-base font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>

export function FeeTag({ status }: { status: string }) {
  if (status === 'paid') return <Tag tone="good">✓ Paid</Tag>
  if (status === 'overdue') return <Tag tone="bad">! Overdue</Tag>
  return <Tag tone="wait">{status === 'partial' ? 'Part paid' : 'Pending'}</Tag>
}

export const Stat = ({ label, value, note, to, bad }: { label: string; value: ReactNode; note?: ReactNode; to?: string; bad?: boolean }) => {
  const inner = <>
    <p className="text-base text-soft">{label}</p>
    <p className={`font-display text-2xl font-bold sm:text-3xl ${bad ? 'text-margin' : ''}`}>{value}</p>
    {note && <p className="text-base text-soft">{note}</p>}
  </>
  const cls = 'block rounded-lg border border-rule bg-sheet p-4'
  return to ? <Link to={to} className={`${cls} hover:border-pen`}>{inner}</Link> : <div className={cls}>{inner}</div>
}

export const Empty = ({ children }: { children: ReactNode }) =>
  <div className="rounded-lg border border-dashed border-[#a9b6cc] p-6 text-center text-soft">{children}</div>

export const Problem = ({ error }: { error: unknown }) =>
  error ? <p role="alert" className="rounded-md bg-margin-wash px-3 py-2 text-margin">{errorText(error)}</p> : null

/** Shows a query's data once it is there, and its error if it fails. */
export function Load<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>
  if (query.error) return <div className="space-y-3"><Problem error={query.error} /><Button kind="plain" onClick={() => query.refetch()}>Try again</Button></div>
  return <p role="status" className="py-6 text-soft">Loading…</p>
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}
      className="m-auto w-[min(36rem,calc(100vw-1.5rem))] rounded-lg bg-sheet p-0 text-ink backdrop:bg-ink/50">
      <div className="flex items-center justify-between gap-3 border-b border-rule px-5 py-3">
        <h2 className="text-xl">{title}</h2>
        <Button kind="quiet" onClick={() => ref.current?.close()}>Close</Button>
      </div>
      <div className="space-y-4 p-5">{children}</div>
    </dialog>
  )
}

/** A form that runs `onSave` with its fields, and shows progress and errors. */
export function Form({ onSave, save, label, children, extra }: {
  onSave: (f: FormData) => void
  save: { isPending: boolean; error: unknown }
  label: string
  children: ReactNode
  extra?: ReactNode
}) {
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSave(new FormData(e.currentTarget)) }}>
      {children}
      <Problem error={save.error} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : label}</Button>
        {extra}
      </div>
    </form>
  )
}

export const text = (f: FormData, name: string) => String(f.get(name) ?? '').trim()

export function Tabs<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([v, name]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
          className={`min-h-11 rounded-full border px-4 font-semibold ${v === value ? 'border-pen bg-pen text-white' : 'border-[#8a97ae] bg-sheet hover:border-pen'}`}>
          {name}
        </button>
      ))}
    </div>
  )
}
