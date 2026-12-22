import { useMutation } from '@tanstack/react-query'
import { Button, Field, Form, Load, Page, Problem, Section, Sheet, text } from '../components/ui'
import { useSave, useSettings } from '../lib/data'
import { normalizePhone, today } from '../lib/format'
import { all, db, ok } from '../lib/supabase'

// Parents before children, so scripts/restore.mjs can put rows back in this order.
const BACKUP = [
  ['settings', 'id'], ['batches', 'id'], ['batch_sessions', 'id'], ['students', 'id'], ['guardians', 'id'], ['attendance', 'student_id,date'],
  ['fee_dues', 'id'], ['payments', 'id'], ['tests', 'id'], ['marks', 'test_id,student_id'], ['materials', 'id'], ['notices', 'id'], ['enquiries', 'id'], ['message_log', 'topic,student_id'],
] as const

export function Settings() {
  const settings = useSettings()
  const save = useSave((f: FormData) => {
    const phone = text(f, 'phone') ? normalizePhone(text(f, 'phone')) : ''
    if (phone === null) throw new Error('Enter a 10-digit mobile number.')
    const subjects = [...new Set(text(f, 'subjects').split(',').map((s) => s.trim()).filter(Boolean))]
    if (subjects.length === 0) throw new Error('Add at least one subject.')
    return ok(db.from('settings').update({ tagline: text(f, 'tagline'), about: text(f, 'about'), phone, email: text(f, 'email'), address: text(f, 'address'), subjects, fee_due_day: Number(f.get('fee_due_day')) }).eq('id', true).select())
  })
  const backup = useMutation({ mutationFn: async () => {
    const tables: Record<string, unknown[]> = {}
    for (const [table, keys] of BACKUP) {
      tables[table] = await all<unknown>((a, b) => {
        let q = db.from(table).select('*')
        for (const k of keys.split(',')) q = q.order(k as never)
        return q.range(a, b)
      })
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify({ made_at: new Date().toISOString(), tables })], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: `shiksha-backup-${today()}.json` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return tables.students.length
  } })
  return (
    <Page title="Settings and backup">
      <Load query={settings}>{(s) => (
        <Sheet><Form save={save} label="Save settings" onSave={(f) => save.mutate(f)} extra={save.isSuccess && <span role="status" className="font-semibold text-tick">✓ Saved</span>}>
          <h2 className="text-xl">Your public page</h2>
          <Field label="One line about the classes"><input name="tagline" maxLength={200} defaultValue={s.tagline} /></Field>
          <Field label="About the classes"><textarea name="about" rows={5} maxLength={3000} defaultValue={s.about} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone number" hint="Everyone can see this"><input name="phone" type="tel" defaultValue={s.phone.slice(2)} /></Field>
            <Field label="Email"><input name="email" type="email" maxLength={200} defaultValue={s.email} /></Field>
          </div>
          <Field label="Address"><textarea name="address" maxLength={500} defaultValue={s.address} /></Field>
          <h2 className="pt-2 text-xl">Classes</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Subjects" hint="Separate them with commas"><input name="subjects" required defaultValue={s.subjects.join(', ')} /></Field>
            <Field label="Fees are due on day" hint="From 1 to 28 of each month"><input name="fee_due_day" type="number" min={1} max={28} required defaultValue={s.fee_due_day} /></Field>
          </div>
        </Form></Sheet>
      )}</Load>
      <Section title="Backup">
        <Sheet className="space-y-3">
          <p>The free plan keeps no backups, so download one every week. The file has every student’s details, so keep it somewhere private. It does not include uploaded files.</p>
          <Button kind="plain" disabled={backup.isPending} onClick={() => backup.mutate()}>{backup.isPending ? 'Preparing…' : 'Download backup'}</Button>
          {backup.isSuccess && <p role="status" className="font-semibold text-tick">✓ Downloaded, with {backup.data} students</p>}
          <Problem error={backup.error} />
        </Sheet>
      </Section>
    </Page>
  )
}
