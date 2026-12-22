import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { Button, Empty, Field, Form, Load, Page, Section, Sheet, text } from '../components/ui'
import { useBatches, useSave, useSettings, useStudents, type Student } from '../lib/data'
import { CLASS_LEVELS, normalizePhone, rupees, today } from '../lib/format'
import { db, ok } from '../lib/supabase'
import { activeOnly, batchOptions } from './shared'

export function StudentForm() {
  const { id } = useParams()
  const students = useStudents()
  if (!id) return <Page title="Add student"><Editor /></Page>
  return <Page title="Edit student"><Load query={students}>{(all) => {
    const s = all.find((x) => x.id === id)
    return s ? <Editor key={id} student={s} /> : <Empty>This student does not exist.</Empty>
  }}</Load></Page>
}

function Editor({ student: s }: { student?: Student }) {
  const [params] = useSearchParams() // an enquiry fills in what it knows
  const batches = useBatches(), settings = useSettings()
  const go = useNavigate()
  const [batchId, setBatchId] = useState(s?.batch_id ?? '')
  const [parents, setParents] = useState(s?.guardians.length ? s.guardians.map((g) => ({ name: g.name, phone: g.phone.slice(2) }))
    : [{ name: params.get('parent') ?? '', phone: params.get('phone')?.slice(2) ?? '' }])
  const save = useSave(async (f: FormData) => {
    const guardians = parents.filter((p) => p.name.trim() || p.phone.trim()).map((p) => {
      const phone = normalizePhone(p.phone)
      if (!phone) throw new Error(`"${p.phone}" is not a 10-digit mobile number.`)
      return { name: p.name.trim(), phone }
    })
    if (new Set(guardians.map((g) => g.phone)).size < guardians.length) throw new Error('The same phone number is there twice.')
    return ok(db.rpc('save_student', { p: {
      id: s?.id ?? null, name: text(f, 'name'), batch_id: batchId, class_level: Number(f.get('class_level')), school: text(f, 'school'),
      subjects: f.getAll('subjects').map(String), monthly_fee: text(f, 'monthly_fee') ? Number(f.get('monthly_fee')) : null,
      joined_on: text(f, 'joined_on'), active: s ? f.get('active') === 'yes' : true, guardians,
    } }))
  }, (id) => go(`/admin/students/${id}`, { replace: true }))

  if (batches.data && activeOnly(batches.data).length === 0) return <Empty>Add a batch first, under “Batches and timings”.</Empty>
  return (
    <Load query={batches}>{(all) => <Load query={settings}>{(set) => {
      const batch = all.find((b) => b.id === batchId)
      const subjects = [...new Set([...set.subjects, ...(s?.subjects ?? [])])]
      return (
        <Form save={save} label={s ? 'Save changes' : 'Add student'} onSave={(f) => save.mutate(f)}>
          <Sheet className="grid gap-4 sm:grid-cols-2">
            <Field label="Student’s name"><input name="name" required maxLength={120} defaultValue={s?.name} /></Field>
            <Field label="Batch"><select required value={batchId} onChange={(e) => setBatchId(e.target.value)}><option value="">Choose a batch</option>{batchOptions(all, s?.batch_id)}</select></Field>
            <Field label="Class"><select key={batchId} name="class_level" defaultValue={(s && s.batch_id === batchId ? s.class_level : batch?.class_level) ?? 6}>{CLASS_LEVELS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></Field>
            <Field label="School (optional)"><input name="school" defaultValue={s?.school} /></Field>
            <Field label="Monthly fee" hint={batch ? `Leave empty to use the batch’s fee, ${rupees(batch.monthly_fee)}` : 'Leave empty to use the batch’s fee'}><input name="monthly_fee" type="number" inputMode="numeric" min={0} step={1} defaultValue={s?.monthly_fee ?? ''} /></Field>
            <Field label="Joined on"><input name="joined_on" type="date" required defaultValue={s?.joined_on ?? today()} /></Field>
            <fieldset className="sm:col-span-2"><legend className="mb-1 font-semibold">Subjects</legend><div className="flex flex-wrap gap-x-5">
              {subjects.map((x) => <label key={x} className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-pen" name="subjects" value={x} defaultChecked={s ? s.subjects.includes(x) : true} />{x}</label>)}</div></fieldset>
            {s && <Field label="Status"><select name="active" defaultValue={s.active ? 'yes' : 'no'}><option value="yes">Studying here</option><option value="no">Left the classes</option></select></Field>}
          </Sheet>
          <Section title="Parents">
            <p>These phone numbers can log in and see this student. WhatsApp messages go to the first one. For brothers and sisters, use the same number on each.</p>
            {parents.map((p, i) => {
              const set = (change: Partial<typeof p>) => setParents(parents.map((x, j) => (j === i ? { ...x, ...change } : x)))
              return <Sheet key={i} className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
                <Field label="Parent’s name"><input value={p.name} onChange={(e) => set({ name: e.target.value })} /></Field>
                <Field label="Mobile number"><input type="tel" required={i === 0} value={p.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
                {parents.length > 1 && <Button kind="danger" onClick={() => setParents(parents.filter((_, j) => j !== i))}>Remove</Button>}
              </Sheet>
            })}
            {parents.length < 3 && <Button kind="plain" onClick={() => setParents([...parents, { name: '', phone: '' }])}>Add another parent</Button>}
          </Section>
        </Form>
      )
    }}</Load>}</Load>
  )
}
