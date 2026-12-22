import { useState } from 'react'
import { Calendar } from '../components/Calendar'
import { Button, Dialog, Empty, Field, Form, LinkButton, List, Load, Page, Problem, Section, text } from '../components/ui'
import { useBatches, useNotices, useSave, type Notice } from '../lib/data'
import { dateOfTimestamp, formatDate } from '../lib/format'
import { db, ok } from '../lib/supabase'
import { batchOptions, confirmed } from './shared'

const KINDS = { general: 'General', holiday: 'Holiday', timing: 'Timing change', test: 'Test date' }

export function Notices() {
  const notices = useNotices(), batches = useBatches()
  const [open, setOpen] = useState<Notice | 'new' | null>(null)
  const remove = useSave((id: string) => ok(db.from('notices').delete().eq('id', id).select()))
  return (
    <Page title="Notices and calendar" actions={<Button onClick={() => setOpen('new')}>Add notice</Button>}>
      <Calendar />
      <Section title="All notices">
        <Problem error={remove.error} />
        <Load query={notices}>{(all) => all.length === 0 ? <Empty>No notices yet.</Empty> : <List>{all.map((n) => (
          <li key={n.id} className="space-y-1 p-4">
            <p className="font-semibold">{n.title}</p>
            <p className="text-base text-soft">{KINDS[n.kind as keyof typeof KINDS]}, {n.batch_id ? batches.data?.find((b) => b.id === n.batch_id)?.name : 'all batches'}{n.starts_on && `, ${formatDate(n.starts_on)}`}{n.ends_on && n.ends_on !== n.starts_on && ` to ${formatDate(n.ends_on)}`}. Posted {formatDate(dateOfTimestamp(n.created_at))}.</p>
            {n.body && <p className="whitespace-pre-line">{n.body}</p>}
            <div className="flex flex-wrap"><LinkButton kind="quiet" to={`/admin/messages?about=notice&id=${n.id}`}>Tell parents</LinkButton><Button kind="quiet" onClick={() => setOpen(n)}>Edit</Button>
              <Button kind="danger" disabled={remove.isPending} onClick={() => confirmed(`Delete "${n.title}"?`) && remove.mutate(n.id)}>Delete</Button></div>
          </li>
        ))}</List>}</Load>
      </Section>
      {open && <NoticeDialog notice={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
    </Page>
  )
}

function NoticeDialog({ notice: n, onClose }: { notice?: Notice; onClose: () => void }) {
  const batches = useBatches().data
  const [kind, setKind] = useState(n?.kind ?? 'general')
  const save = useSave((f: FormData) => {
    const starts_on = text(f, 'starts_on') || null, ends_on = text(f, 'ends_on') || null
    if (ends_on && (!starts_on || ends_on < starts_on)) throw new Error('The last day must be on or after the first day.')
    const row = { kind, title: text(f, 'title'), body: text(f, 'body'), batch_id: text(f, 'batch_id') || null, starts_on, ends_on }
    return ok(n ? db.from('notices').update(row).eq('id', n.id).select() : db.from('notices').insert(row).select())
  }, onClose)
  return (
    <Dialog title={n ? 'Edit notice' : 'Add notice'} onClose={onClose}>
      <Form save={save} label={n ? 'Save notice' : 'Post notice'} onSave={(f) => save.mutate(f)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kind"><select value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(KINDS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="For"><select name="batch_id" defaultValue={n?.batch_id ?? ''}><option value="">All batches</option>{batchOptions(batches, n?.batch_id)}</select></Field>
        </div>
        <Field label="Title"><input name="title" required maxLength={200} defaultValue={n?.title} /></Field>
        <Field label="Details (optional)"><textarea name="body" maxLength={2000} defaultValue={n?.body} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={kind === 'general' ? 'Date (optional)' : 'First day'} hint="Shows on the calendar"><input name="starts_on" type="date" required={kind !== 'general'} defaultValue={n?.starts_on ?? ''} /></Field>
          <Field label="Last day (optional)" hint="If it is more than one day"><input name="ends_on" type="date" defaultValue={n?.ends_on ?? ''} /></Field>
        </div>
      </Form>
    </Dialog>
  )
}
