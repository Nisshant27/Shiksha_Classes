import { useState } from 'react'
import { Button, Field, LinkButton, Load, Page, Problem, Sheet } from '../components/ui'
import { useBatches, useSave, useSettings } from '../lib/data'
import type { Json } from '../lib/database.types'
import { readStudents, TEMPLATE } from '../lib/students-csv'
import { db, ok } from '../lib/supabase'
import { activeOnly } from './shared'

export function ImportStudents() {
  const batches = useBatches(), settings = useSettings()
  const [source, setSource] = useState('')
  const save = useSave(async (rows: Json) => (await ok(db.rpc('import_students', { p_rows: rows }))) as { added: number; skipped: number })
  const pick = async (file?: File) => {
    if (!file) return
    save.reset()
    setSource(await file.text())
  }
  if (save.data) return (
    <Page title="Import students">
      <Sheet className="space-y-4"><p role="status" className="text-lg">Added {save.data.added} students.{save.data.skipped > 0 && ` ${save.data.skipped} were already here and were left as they are.`}</p>
        <div className="flex flex-wrap gap-2"><LinkButton to="/admin/students">See students</LinkButton><LinkButton kind="plain" to="/admin/messages?about=invite">Invite parents to log in</LinkButton></div></Sheet>
    </Page>
  )
  return (
    <Page title="Import students">
      <Load query={batches}>{(all) => <Load query={settings}>{(set) => {
        const { rows, problem } = source.trim() ? readStudents(source, activeOnly(all), set.subjects) : { rows: [], problem: null }
        const good = rows.filter((r) => r.student), bad = rows.filter((r) => r.error)
        return <>
          <Sheet className="space-y-3">
            <ol className="list-decimal space-y-2 pl-5">
              <li><a className="text-pen underline underline-offset-4" download="shiksha-students.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`}>Download the empty sheet</a> and open it in Excel or Google Sheets.</li>
              <li>Fill in one row for each student. In “Batch”, write the batch name: {activeOnly(all).map((b) => b.name).join(', ') || 'add your batches first'}.</li>
              <li>Copy all the rows, with the column names, and paste them below. Or save the sheet as CSV and choose the file.</li>
            </ol>
          </Sheet>
          <Field label="Paste the rows here"><textarea className="font-mono text-base whitespace-pre" rows={8} value={source} onChange={(e) => { save.reset(); setSource(e.target.value) }} /></Field>
          <Field label="Or choose a CSV file"><input type="file" accept=".csv,text/csv" onChange={(e) => pick(e.target.files?.[0])} /></Field>
          <Problem error={problem && new Error(problem)} />
          {bad.length > 0 && <Sheet className="space-y-2">
            <h2 className="text-lg text-margin">Fix {bad.length} {bad.length === 1 ? 'row' : 'rows'} in the sheet first</h2>
            <ul>{bad.slice(0, 50).map((r) => <li key={r.line}>Row {r.line}{r.name && `, ${r.name}`}: {r.error}</li>)}</ul></Sheet>}
          {good.length > 0 && <Sheet className="space-y-3">
            <h2 className="text-lg">{good.length} {good.length === 1 ? 'student is' : 'students are'} ready</h2>
            <p className="text-soft">{good.slice(0, 5).map((r) => `${r.name} (${r.batch})`).join(', ')}{good.length > 5 && ` and ${good.length - 5} more`}</p>
            <Problem error={save.error} />
            <Button disabled={bad.length > 0 || save.isPending} onClick={() => save.mutate(good.map((r) => r.student) as Json)}>{save.isPending ? 'Adding…' : `Add ${good.length} students`}</Button>
          </Sheet>}
        </>
      }}</Load>}</Load>
    </Page>
  )
}
