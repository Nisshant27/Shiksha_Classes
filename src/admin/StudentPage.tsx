import { useState } from 'react'
import { useParams } from 'react-router'
import { AttendanceCalendar, FeeHistory, Progress } from '../components/student-views'
import { Button, buttonClass, Empty, LinkButton, Load, Page, Section, Sheet, Tag } from '../components/ui'
import { useFees, useStudents, type Fee } from '../lib/data'
import { formatDate, formatPhone, rupees } from '../lib/format'
import { feeReminder, inviteMessage, whatsappLink } from '../lib/whatsapp'
import { FeeDialog } from './FeeDialog'

export function StudentPage() {
  const { id = '' } = useParams()
  const students = useStudents()
  const unpaid = useFees({ student: id, unpaid: true }).data ?? []
  const [fee, setFee] = useState<Fee | null>(null)
  return (
    <Load query={students}>{(all) => {
      const s = all.find((x) => x.id === id)
      if (!s) return <Empty>This student does not exist.</Empty>
      return (
        <Page title={s.name} actions={<LinkButton kind="plain" to={`/admin/students/${id}/edit`}>Edit details</LinkButton>}>
          {!s.active && <Tag tone="wait">Left the classes</Tag>}
          <Sheet>
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {[['Batch', s.batches.name], ['Class', String(s.class_level)], ['School', s.school || '–'], ['Subjects', s.subjects.join(', ') || '–'],
                ['Monthly fee', rupees(s.monthly_fee ?? s.batches.monthly_fee)], ['Joined', formatDate(s.joined_on)]].map(([k, v]) => (
                <div key={k} className="flex gap-3"><dt className="w-28 shrink-0 text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>))}
            </dl>
            <ul className="mt-4 space-y-3 border-t border-rule pt-4">
              {s.guardians.map((g) => (
                <li key={g.phone} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{g.name || 'Parent'}<a className="block text-pen underline underline-offset-4" href={`tel:+${g.phone}`}>{formatPhone(g.phone)}</a></span>
                  <span className="flex flex-wrap gap-2">
                    {unpaid.length > 0 && <a className={buttonClass('plain')} target="_blank" rel="noreferrer" href={whatsappLink(feeReminder(g.name, s.name, unpaid), g.phone)}>Fee reminder</a>}
                    <a className={buttonClass('plain')} target="_blank" rel="noreferrer" href={whatsappLink(inviteMessage(g.name, s.name), g.phone)}>Login invite</a>
                  </span>
                </li>
              ))}
            </ul>
          </Sheet>
          <Section title="Fees"><FeeHistory studentId={id} action={(f) => <Button kind="plain" onClick={() => setFee(f)}>{f.balance > 0 ? 'Record payment' : 'Change'}</Button>} /></Section>
          <Section title="Test marks"><Progress studentId={id} /></Section>
          <Section title="Attendance"><AttendanceCalendar studentId={id} /></Section>
          {fee && <FeeDialog fee={fee} studentName={s.name} onClose={() => setFee(null)} />}
        </Page>
      )
    }}</Load>
  )
}
