import { useState } from 'react'
import { Button, Dialog, Empty, Field, Form, List, Load, Page, Problem, Section, Sheet, Tag, text } from '../components/ui'
import { useBatches, useSave, useSettings, type Batch } from '../lib/data'
import { CLASS_LEVELS, formatTime, rupees, WEEKDAYS } from '../lib/format'
import { db, ok } from '../lib/supabase'

export function Batches() {
  const batches = useBatches()
  const [open, setOpen] = useState<Batch | 'new' | null>(null)
  return (
    <Page title="Batches and timings" actions={<Button onClick={() => setOpen('new')}>Add batch</Button>}>
      <Load query={batches}>{(all) => all.length === 0 ? <Empty>No batches yet. Add your first one to begin.</Empty> : (
        <div className="space-y-8">{all.map((b) => (
          <Section key={b.id} title={b.name} actions={<Button kind="plain" onClick={() => setOpen(b)}>Edit batch</Button>}>
            <p>Class {b.class_level}, {rupees(b.monthly_fee)} a month {!b.active && <Tag tone="wait">Closed</Tag>}</p>
            <Timings batch={b} />
          </Section>
        ))}</div>
      )}</Load>
      {open && <BatchDialog batch={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
    </Page>
  )
}

function BatchDialog({ batch: b, onClose }: { batch?: Batch; onClose: () => void }) {
  const save = useSave((f: FormData) => {
    const row = { name: text(f, 'name'), class_level: Number(f.get('class_level')), monthly_fee: Number(f.get('monthly_fee')), active: b ? f.get('active') === 'yes' : true }
    return ok(b ? db.from('batches').update(row).eq('id', b.id).select() : db.from('batches').insert(row).select())
  }, onClose)
  return (
    <Dialog title={b ? 'Edit batch' : 'Add batch'} onClose={onClose}>
      <Form save={save} label="Save batch" onSave={(f) => save.mutate(f)}>
        <Field label="Name" hint="For example, Class 8 or Class 8 Evening"><input name="name" required maxLength={60} defaultValue={b?.name} /></Field>
        <Field label="Class"><select name="class_level" defaultValue={b?.class_level}>{CLASS_LEVELS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></Field>
        <Field label="Monthly fee in rupees" hint="Fees already created do not change."><input name="monthly_fee" type="number" inputMode="numeric" min={0} step={1} required defaultValue={b?.monthly_fee} /></Field>
        {b && <Field label="Status"><select name="active" defaultValue={b.active ? 'yes' : 'no'}><option value="yes">Running</option><option value="no">Closed</option></select></Field>}
      </Form>
    </Dialog>
  )
}

function Timings({ batch }: { batch: Batch }) {
  const subjects = useSettings().data?.subjects ?? []
  const [adding, setAdding] = useState(false)
  const add = useSave((f: FormData) => {
    const days = f.getAll('days').map(Number)
    if (days.length === 0) throw new Error('Choose at least one day.')
    if (text(f, 'ends_at') <= text(f, 'starts_at')) throw new Error('The class must end after it starts.')
    return ok(db.from('batch_sessions').insert(days.map((weekday) => ({ batch_id: batch.id, weekday, starts_at: text(f, 'starts_at'), ends_at: text(f, 'ends_at'), subject: text(f, 'subject') }))).select())
  }, () => setAdding(false))
  const remove = useSave((id: string) => ok(db.from('batch_sessions').delete().eq('id', id).select()))
  const sessions = [...batch.batch_sessions].sort((a, b) => a.weekday - b.weekday || a.starts_at.localeCompare(b.starts_at))
  return <>
    {sessions.length > 0 && <List>{sessions.map((s) => (
      <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 py-1 pr-2 pl-4">
        <span><b className="font-semibold">{WEEKDAYS[s.weekday]}</b>, {formatTime(s.starts_at)} to {formatTime(s.ends_at)}{s.subject && `, ${s.subject}`}</span>
        <Button kind="danger" disabled={remove.isPending} aria-label={`Remove ${WEEKDAYS[s.weekday]} ${s.subject}`} onClick={() => remove.mutate(s.id)}>Remove</Button>
      </li>
    ))}</List>}
    <Problem error={remove.error} />
    {adding ? <Sheet>
      <Form save={add} label="Add timings" onSave={(f) => add.mutate(f)} extra={<Button kind="quiet" onClick={() => setAdding(false)}>Cancel</Button>}>
        <fieldset><legend className="mb-1 font-semibold">Days</legend><div className="flex flex-wrap gap-x-5">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <label key={d} className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-pen" name="days" value={d} />{WEEKDAYS[d]}</label>)}</div></fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Starts at"><input name="starts_at" type="time" required /></Field><Field label="Ends at"><input name="ends_at" type="time" required /></Field>
          <Field label="Subject"><select name="subject"><option value="">All subjects</option>{subjects.map((s) => <option key={s}>{s}</option>)}</select></Field>
        </div>
      </Form></Sheet> : <Button kind="plain" onClick={() => setAdding(true)}>Add timings</Button>}
  </>
}
