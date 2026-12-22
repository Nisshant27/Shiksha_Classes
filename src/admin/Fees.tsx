import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button, Dialog, Empty, FeeTag, Field, Form, LinkButton, List, Load, Page, Stat, Tabs, text } from '../components/ui'
import { useFees, useSave, useSettings, useStudents, type Fee } from '../lib/data'
import { addMonths, formatDate, formatMonth, monthOf, rupees, today } from '../lib/format'
import { db, ok } from '../lib/supabase'
import { BatchSelect } from './shared'
import { FeeDialog } from './FeeDialog'

type Show = 'month' | 'overdue'

export function Fees() {
  const [params, setParams] = useSearchParams()
  const show: Show = params.get('show') === 'overdue' ? 'overdue' : 'month'
  const [month, setMonth] = useState(monthOf(today()))
  const [batch, setBatch] = useState(''), [search, setSearch] = useState(''), [unpaidOnly, setUnpaidOnly] = useState(false)
  const [open, setOpen] = useState<Fee | null>(null), [creating, setCreating] = useState(false)
  const fees = useFees(show === 'overdue' ? { unpaid: true } : { month })
  const students = useStudents()
  return (
    <Page title="Fees" actions={<><Button onClick={() => setCreating(true)}>Create monthly fees</Button><LinkButton kind="plain" to="/admin/messages?about=fees">Send reminders</LinkButton></>}>
      <Tabs<Show> label="Show" value={show} options={[['month', 'One month'], ['overdue', 'All overdue']]} onChange={(v) => setParams(v === 'overdue' ? { show: v } : {}, { replace: true })} />
      <div className="flex flex-wrap items-center gap-3">
        {show === 'month' && <input type="month" aria-label="Month" className="field w-auto" value={month.slice(0, 7)} onChange={(e) => e.target.value && setMonth(`${e.target.value}-01`)} />}
        <BatchSelect value={batch} all="All batches" onChange={setBatch} />
        <input type="search" aria-label="Student name" placeholder="Student name" className="field w-full sm:w-56" value={search} onChange={(e) => setSearch(e.target.value)} />
        {show === 'month' && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-pen" checked={unpaidOnly} onChange={(e) => setUnpaidOnly(e.target.checked)} />Unpaid only</label>}
      </div>
      <Load query={students}>{(all) => <Load query={fees}>{(rows) => {
        const byId = new Map(all.map((s) => [s.id, s]))
        const inView = rows.filter((f) => (show === 'month' || f.status === 'overdue') && (!batch || byId.get(f.student_id)?.batch_id === batch))
        const list = inView.filter((f) => (!unpaidOnly || show === 'overdue' || f.balance > 0) && byId.get(f.student_id)?.name.toLowerCase().includes(search.trim().toLowerCase()))
          .sort((a, b) => byId.get(a.student_id)!.name.localeCompare(byId.get(b.student_id)!.name) || a.month.localeCompare(b.month))
        const sum = (k: 'paid' | 'balance') => rupees(inView.reduce((n, f) => n + f[k], 0))
        if (rows.length === 0) return <Empty>{show === 'overdue' ? 'Nothing is overdue.' : <>No fees for {formatMonth(month)} yet. Choose “Create monthly fees” to add them for every student.</>}</Empty>
        return <>
          <div className="grid grid-cols-2 gap-3">
            {show === 'month' && <Stat label={`Paid for ${formatMonth(month)}`} value={sum('paid')} />}
            <Stat label={show === 'month' ? 'Still to come' : 'Overdue'} value={sum('balance')} bad={show === 'overdue'} />
          </div>
          {list.length === 0 ? <Empty>No fees match.</Empty> : <List>{list.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0"><Link to={`/admin/students/${f.student_id}`} className="font-semibold hover:text-pen">{byId.get(f.student_id)?.name}</Link>
                <p className="text-base text-soft">{byId.get(f.student_id)?.batches.name}{show === 'overdue' && `, ${formatMonth(f.month)}`}, {f.balance ? `${rupees(f.balance)} due ${formatDate(f.due_date)}` : rupees(f.amount)}</p></div>
              <div className="flex items-center gap-2"><FeeTag status={f.status} /><Button kind="plain" onClick={() => setOpen(f)}>{f.balance > 0 ? 'Record payment' : 'View'}</Button></div>
            </li>
          ))}</List>}
        </>
      }}</Load>}</Load>
      {open && <FeeDialog fee={open} studentName={students.data?.find((s) => s.id === open.student_id)?.name ?? ''} onClose={() => setOpen(null)} />}
      {creating && <CreateFees onClose={() => setCreating(false)} onDone={(m) => { setMonth(m); setParams({}, { replace: true }) }} />}
    </Page>
  )
}

function CreateFees({ onClose, onDone }: { onClose: () => void; onDone: (month: string) => void }) {
  const day = String(useSettings().data?.fee_due_day ?? 10).padStart(2, '0')
  const [month, setMonth] = useState(monthOf(today()))
  const create = useSave(async (due: string) => (await ok(db.rpc('create_dues', { p_month: month, p_due_date: due }))) ?? 0, () => onDone(month))
  return (
    <Dialog title="Create monthly fees" onClose={onClose}>
      {create.data !== undefined ? <>
        <p role="status">{create.data === 0 ? `Every student already has a ${formatMonth(month)} fee.` : `Added the ${formatMonth(month)} fee for ${create.data} students.`}</p>
        <Button onClick={onClose}>Done</Button>
      </> : (
        <Form save={create} label={`Create ${formatMonth(month)} fees`} onSave={(f) => create.mutate(text(f, 'due'))}>
          <p>This adds one month’s fee for every current student. Students who already have it are left as they are, so it is safe to do again after new students join.</p>
          <Field label="Month"><select value={month} onChange={(e) => setMonth(e.target.value)}>
            {[-2, -1, 0, 1].map((n) => addMonths(monthOf(today()), n)).map((m) => <option key={m} value={m}>{formatMonth(m)}</option>)}</select></Field>
          <Field label="Due date"><input key={month + day} name="due" type="date" defaultValue={`${month.slice(0, 7)}-${day}`} required /></Field>
        </Form>
      )}
    </Dialog>
  )
}
