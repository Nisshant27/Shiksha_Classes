import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Button, Dialog, Empty, Field, Form, List, Load, Page, Problem, Tag, text } from '../components/ui'
import { useBatches, useSave, useSettings, useStudents, useTests, type Student, type Test } from '../lib/data'
import { formatDate, percent, today } from '../lib/format'
import { db, ok, type Row } from '../lib/supabase'
import { batchOptions, BatchSelect, confirmed } from './shared'

export function Tests() {
  const tests = useTests(), batches = useBatches()
  const [batch, setBatch] = useState(''), [adding, setAdding] = useState(false)
  const go = useNavigate()
  return (
    <Page title="Tests and marks" actions={<Button onClick={() => setAdding(true)}>Add test</Button>}>
      <BatchSelect value={batch} all="All batches" onChange={setBatch} />
      <Load query={tests}>{(all) => {
        const list = all.filter((t) => !batch || t.batch_id === batch)
        return list.length === 0 ? <Empty>No tests yet. Add one to enter marks, or to show parents the date in advance.</Empty> : (
          <List>{list.map((t) => <li key={t.id}><Link to={`/admin/tests/${t.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 px-4 py-2 hover:text-pen">
            <span><b className="font-semibold">{t.subject}: {t.title}</b><span className="block text-base text-soft">{batches.data?.find((b) => b.id === t.batch_id)?.name}, {formatDate(t.held_on)}</span></span>
            {t.held_on > today() && <Tag tone="info">Coming up</Tag>}</Link></li>)}</List>
        )
      }}</Load>
      {adding && <TestDialog onClose={() => setAdding(false)} onSaved={(t) => t.held_on <= today() && go(`/admin/tests/${t.id}`)} />}
    </Page>
  )
}

function TestDialog({ test: t, onClose, onSaved }: { test?: Test; onClose: () => void; onSaved?: (t: Test) => void }) {
  const batches = useBatches().data, settings = useSettings().data
  const save = useSave((f: FormData) => {
    const row = { subject: text(f, 'subject'), title: text(f, 'title'), held_on: text(f, 'held_on'), max_marks: Number(f.get('max_marks')) }
    return ok(t ? db.from('tests').update(row).eq('id', t.id).select().single() : db.from('tests').insert({ ...row, batch_id: text(f, 'batch_id') }).select().single())
  }, (saved) => { onClose(); onSaved?.(saved) })
  return (
    <Dialog title={t ? 'Edit test' : 'Add test'} onClose={onClose}>
      <Form save={save} label="Save test" onSave={(f) => save.mutate(f)}>
        {!t && <Field label="Batch"><select name="batch_id" required>{batchOptions(batches)}</select></Field>}
        <Field label="Subject"><select name="subject" defaultValue={t?.subject} required>{[...new Set([...(settings?.subjects ?? []), ...(t ? [t.subject] : [])])].map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Name" hint="For example, Unit test 3"><input name="title" required maxLength={120} defaultValue={t?.title} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date"><input name="held_on" type="date" required defaultValue={t?.held_on ?? today()} /></Field>
          <Field label="Maximum marks"><input name="max_marks" type="number" inputMode="numeric" min={1} max={999} required defaultValue={t?.max_marks} /></Field>
        </div>
      </Form>
    </Dialog>
  )
}

export function TestMarks() {
  const { id = '' } = useParams()
  const go = useNavigate()
  const tests = useTests(), students = useStudents(), batches = useBatches()
  const [editing, setEditing] = useState(false)
  const marks = useQuery({ queryKey: ['test-marks', id], queryFn: () => ok(db.from('marks').select('*').eq('test_id', id).order('student_id')) })
  const remove = useSave(() => ok(db.from('tests').delete().eq('id', id).select()), () => go('/admin/tests', { replace: true }))
  return (
    <Load query={tests}>{(all) => {
      const t = all.find((x) => x.id === id)
      if (!t) return <Empty>This test does not exist.</Empty>
      return (
        <Page title={`${t.subject}: ${t.title}`} actions={<><Button kind="plain" onClick={() => setEditing(true)}>Edit test</Button>
          <Button kind="danger" disabled={remove.isPending} onClick={() => confirmed('Delete this test and all its marks? This cannot be undone.') && remove.mutate(undefined)}>Delete test</Button></>}>
          <p>{batches.data?.find((b) => b.id === t.batch_id)?.name}, {formatDate(t.held_on)}, out of {t.max_marks}</p>
          <Problem error={remove.error} />
          <Load query={students}>{(list) => <Load query={marks}>{(rows) => {
            const have = new Set(rows.map((r) => r.student_id))
            const shown = list.filter((s) => (s.batch_id === t.batch_id && s.active) || have.has(s.id))
            return shown.length === 0 ? <Empty>No students in this batch.</Empty> : <MarksForm key={JSON.stringify(rows)} test={t} students={shown} rows={rows} />
          }}</Load>}</Load>
          {editing && <TestDialog test={t} onClose={() => setEditing(false)} />}
        </Page>
      )
    }}</Load>
  )
}

type Entry = { score: string; absent: boolean; remark: string }

function MarksForm({ test, students, rows }: { test: Test; students: Student[]; rows: Row<'marks'>[] }) {
  const [entries, setEntries] = useState<Record<string, Entry>>(() => Object.fromEntries(students.map((s) => {
    const m = rows.find((r) => r.student_id === s.id)
    return [s.id, { score: m?.score?.toString() ?? '', absent: m?.absent ?? false, remark: m?.remark ?? '' }]
  })))
  const [dirty, setDirty] = useState(false)
  const set = (id: string, change: Partial<Entry>) => { setDirty(true); setEntries((e) => ({ ...e, [id]: { ...e[id], ...change } })) }
  const save = useSave(async () => {
    const filled = Object.entries(entries).filter(([, e]) => e.score.trim() || e.absent || e.remark.trim())
    // A row that was filled in before and is empty now has to go.
    const emptied = rows.map((r) => r.student_id).filter((id) => !filled.some(([f]) => f === id))
    if (filled.length) await ok(db.from('marks').upsert(filled.map(([student_id, e]) => ({
      test_id: test.id, student_id, score: e.absent || !e.score.trim() ? null : Number(e.score), absent: e.absent, remark: e.remark.trim(),
    }))).select('student_id'))
    if (emptied.length) await ok(db.from('marks').delete().eq('test_id', test.id).in('student_id', emptied).select('student_id'))
  }, () => setDirty(false))
  const scores = rows.flatMap((r) => r.score ?? [])
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(undefined) }}>
      {scores.length > 0 && <p className="text-soft">{scores.length} marked, average {percent(scores.reduce((a, b) => a + b, 0), scores.length * test.max_marks)}%</p>}
      <List>{students.map((s) => {
        const e = entries[s.id]
        return <li key={s.id} className="grid grid-cols-[1fr_6rem_auto] items-center gap-x-3 gap-y-2 p-3 md:grid-cols-[14rem_6rem_auto_1fr]">
          <span className="font-semibold">{s.name}</span>
          <input aria-label={`Marks for ${s.name}`} className="field" type="number" inputMode="decimal" min={0} max={test.max_marks} step="0.25" disabled={e.absent} value={e.absent ? '' : e.score} onChange={(x) => set(s.id, { score: x.target.value })} />
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-pen" checked={e.absent} onChange={(x) => set(s.id, { absent: x.target.checked })} />Absent</label>
          <input aria-label={`Remark for ${s.name}`} placeholder="Remark (optional)" className="field col-span-3 md:col-span-1" maxLength={500} value={e.remark} onChange={(x) => set(s.id, { remark: x.target.value })} />
        </li>
      })}</List>
      <Problem error={save.error} />
      <div className="sticky bottom-16 flex items-center gap-3 border-t border-rule bg-paper py-3 lg:bottom-0">
        <Button type="submit" disabled={!dirty || save.isPending}>{save.isPending ? 'Saving…' : 'Save marks'}</Button>
        {!dirty && rows.length > 0 && <span role="status" className="font-semibold text-tick">✓ Saved</span>}
      </div>
    </form>
  )
}
