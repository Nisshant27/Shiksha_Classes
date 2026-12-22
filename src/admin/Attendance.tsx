import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button, Empty, LinkButton, Load, Page, Problem } from '../components/ui'
import { useBatches, useSave, useStudents, type Student } from '../lib/data'
import { formatDay, today } from '../lib/format'
import { db, ok } from '../lib/supabase'
import { activeOnly, BatchSelect, confirmed } from './shared'

export function Attendance() {
  const [params, setParams] = useSearchParams()
  const batches = useBatches(), students = useStudents()
  const batch = params.get('batch') ?? activeOnly(batches.data)[0]?.id ?? ''
  const date = params.get('date') ?? today()
  const set = (k: string, v: string) => setParams((p) => { p.set(k, v); return p }, { replace: true })
  const saved = useQuery({
    queryKey: ['attendance-day', batch, date], enabled: !!batch && !!date,
    queryFn: () => ok(db.from('attendance').select('student_id, present').eq('batch_id', batch).eq('date', date).order('student_id')),
  })
  return (
    <Page title="Attendance">
      <div className="flex flex-wrap gap-3">
        <BatchSelect value={batch} onChange={(b) => set('batch', b)} />
        <input type="date" aria-label="Date" className="field w-auto" max={today()} value={date} onChange={(e) => e.target.value && set('date', e.target.value)} />
      </div>
      {batches.data && !batch && <Empty>Add a batch first.</Empty>}
      {batch && <Load query={students}>{(all) => <Load query={saved}>{(rows) => {
        const marked = new Set(rows.map((r) => r.student_id))
        const list = all.filter((s) => (s.batch_id === batch && s.active && s.joined_on <= date) || marked.has(s.id))
        // The key starts afresh when the batch, the date or the saved register changes, but not when
        // the same register is fetched again, which would lose taps that are not saved yet.
        return list.length === 0 ? <Empty>No students in this batch on this date.</Empty>
          : <Register key={`${batch} ${date} ${JSON.stringify(rows)}`} batch={batch} date={date} students={list}
            marked={rows.length > 0} before={rows.filter((r) => !r.present).map((r) => r.student_id)} />
      }}</Load>}</Load>}
    </Page>
  )
}

function Register({ batch, date, students, before, marked }: { batch: string; date: string; students: Student[]; before: string[]; marked: boolean }) {
  const [absent, setAbsent] = useState(() => new Set(before))
  const save = useSave((ids: string[]) => ok(db.rpc('save_attendance', { p_batch_id: batch, p_date: date, p_absent: ids })))
  const clear = useSave(async () => { const { error } = await db.rpc('clear_attendance', { p_batch_id: batch, p_date: date }); if (error) throw error })
  const toggle = (id: string) => setAbsent((old) => { const next = new Set(old); if (!next.delete(id)) next.add(id); return next })
  const changed = !marked || absent.size !== before.length || before.some((id) => !absent.has(id))
  return (
    <div className="space-y-4">
      <p className="text-lg">Tap only the students who are absent. Everyone else is saved as present.</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {students.map((s) => {
          const out = absent.has(s.id)
          return <li key={s.id}>
            <button type="button" aria-pressed={out} onClick={() => toggle(s.id)}
              className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-md border px-4 text-left ${out ? 'border-margin bg-margin-wash font-semibold text-margin' : 'border-rule bg-sheet hover:border-pen'}`}>
              {s.name}<span className={out ? '' : 'text-soft'}>{out ? 'Absent' : 'Present'}</span>
            </button>
          </li>
        })}
      </ul>
      <Problem error={save.error ?? clear.error} />
      <div className="sticky bottom-16 flex flex-wrap items-center gap-3 border-t border-rule bg-paper py-3 lg:bottom-0">
        <Button disabled={!changed || save.isPending} onClick={() => save.mutate([...absent])}>
          {save.isPending ? 'Saving…' : `Save: ${absent.size} absent, ${students.length - absent.size} present`}
        </Button>
        {marked && !changed && <>
          <span role="status" className="font-semibold text-tick">✓ Saved for {formatDay(date)}</span>
          {before.length > 0 && <LinkButton kind="quiet" to={`/admin/messages?about=absent&batch=${batch}&date=${date}`}>Tell parents</LinkButton>}
          <Button kind="danger" disabled={clear.isPending} onClick={() => confirmed(`Remove attendance for ${formatDay(date)}? Use this if there was no class.`) && clear.mutate(undefined)}>No class this day</Button>
        </>}
      </div>
    </div>
  )
}
