import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { FeesChart, type FeeMonth } from '../components/charts'
import { Empty, LinkButton, List, Load, Page, Section, Sheet, Stat } from '../components/ui'
import { formatDay, formatMonth, formatSize, rupees, today } from '../lib/format'
import { db, ok } from '../lib/supabase'

type Summary = {
  collected_this_month: number; pending: number; overdue: number; overdue_students: number; students: number
  dues_created: boolean; new_enquiries: number; storage_bytes: number; months: FeeMonth[]
  batches: { id: string; name: string; students: number; attendance: number | null; average_marks: number | null; has_class_today: boolean; marked_today: boolean }[]
}
const GB = 1024 ** 3

export function Dashboard() {
  const summary = useQuery({ queryKey: ['dashboard'], queryFn: async () => (await ok(db.rpc('admin_dashboard'))) as unknown as Summary })
  return (
    <Page title={formatDay(today())}>
      <Load query={summary}>{(s) => {
        const unmarked = s.batches.filter((b) => b.has_class_today && !b.marked_today && b.students > 0)
        const todo = [
          s.batches.length === 0 && { to: '/admin/batches', text: 'Add your batches and their timings' },
          s.batches.length > 0 && s.students === 0 && { to: '/admin/students/import', text: 'Add your students from an Excel sheet' },
          !s.dues_created && s.students > 0 && { to: '/admin/fees', text: `Create the ${formatMonth(today())} fees` },
          ...unmarked.map((b) => ({ to: `/admin/attendance?batch=${b.id}`, text: `Mark attendance for ${b.name}` })),
          s.new_enquiries > 0 && { to: '/admin/enquiries', text: `${s.new_enquiries} new admission ${s.new_enquiries === 1 ? 'enquiry' : 'enquiries'}` },
          s.storage_bytes > 0.8 * GB && { to: '/admin/materials', text: `File space is nearly full: ${formatSize(s.storage_bytes)} of 1 GB used` },
        ].filter((x) => !!x)
        return <>
          <Section title="To do today">
            {todo.length === 0 ? <Empty>All done for today.</Empty> : (
              <List>{todo.map((t) => <li key={t.text}><Link to={t.to} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2 font-semibold hover:text-pen">{t.text}<span aria-hidden>›</span></Link></li>)}</List>
            )}
          </Section>
          <Section title="Fees" actions={s.overdue_students > 0 && <LinkButton kind="plain" to="/admin/messages?about=fees">Send reminders</LinkButton>}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Collected this month" value={rupees(s.collected_this_month)} />
              <Stat to="/admin/fees" label="Pending in all" value={rupees(s.pending)} />
              <Stat to="/admin/fees?show=overdue" label="Overdue" value={rupees(s.overdue)} bad={s.overdue > 0} note={`${s.overdue_students} ${s.overdue_students === 1 ? 'student' : 'students'}`} />
            </div>
            <Sheet><h3 className="mb-3 text-lg">Fees billed for each month</h3><FeesChart months={s.months} /></Sheet>
          </Section>
          <Section title={`Batches (${s.students} students)`}>
            <div className="overflow-x-auto rounded-lg border border-rule bg-sheet">
              <table className="w-full text-right">
                <thead className="text-base text-soft"><tr className="align-bottom">
                  <th className="px-4 py-2 text-left font-normal">Batch</th><th className="px-2 py-2 font-normal">Students</th>
                  <th className="px-2 py-2 font-normal">Attendance,<br />30 days</th><th className="px-4 py-2 font-normal">Average marks,<br />90 days</th></tr></thead>
                <tbody className="tabular-nums">{s.batches.map((b) => (
                  <tr key={b.id} className="border-t border-rule"><td className="px-4 py-2.5 text-left font-semibold whitespace-nowrap"><Link className="text-pen underline underline-offset-4" to={`/admin/students?batch=${b.id}`}>{b.name}</Link></td>
                    <td className="px-2">{b.students}</td><td className="px-2">{b.attendance === null ? '–' : `${b.attendance}%`}</td><td className="px-4">{b.average_marks === null ? '–' : `${b.average_marks}%`}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </Section>
        </>
      }}</Load>
    </Page>
  )
}
