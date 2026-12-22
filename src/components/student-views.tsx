// What a parent sees about their child. Mom's page for a student uses the same views.
import { useState } from 'react'
import { Link } from 'react-router'
import { useAttendance, useFees, useMarks, usePayments, type Fee } from '../lib/data'
import { formatDate, formatMonth, monthOf, percent, receiptNo, rupees, today } from '../lib/format'
import { ScoreChart } from './charts'
import { MonthGrid } from './MonthGrid'
import { Empty, FeeTag, List, Load, Sheet, Tabs } from './ui'

export function FeeHistory({ studentId, action }: { studentId: string; action?: (fee: Fee) => React.ReactNode }) {
  const fees = useFees({ student: studentId })
  const payments = usePayments(fees.data?.map((f) => f.id) ?? [])
  return (
    <Load query={fees}>{(rows) => rows.length === 0 ? <Empty>No fees have been added yet.</Empty> : (
      <List>
        {rows.map((f) => (
          <li key={f.id} className="space-y-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">{formatMonth(f.month)}</p>
                <p className="text-base text-soft">
                  {f.balance === 0 ? rupees(f.amount) : `${rupees(f.balance)} to pay${f.paid ? ` of ${rupees(f.amount)}` : ''}, due ${formatDate(f.due_date)}`}
                </p>
              </div>
              <div className="flex items-center gap-2"><FeeTag status={f.status} />{action?.(f)}</div>
            </div>
            {payments.data?.filter((p) => p.due_id === f.id).map((p) => (
              <Link key={p.id} to={`/receipt/${p.id}`} className={`block py-1 text-base text-pen underline underline-offset-4 ${p.voided_at ? 'line-through' : ''}`}>
                Receipt {receiptNo(p.receipt_no)}, {rupees(p.amount)} on {formatDate(p.paid_on)}{p.voided_at && ' (cancelled)'}
              </Link>
            ))}
          </li>
        ))}
      </List>
    )}</Load>
  )
}

export function Progress({ studentId }: { studentId: string }) {
  const marks = useMarks(studentId)
  const [chosen, setChosen] = useState('')
  return (
    <Load query={marks}>{(rows) => {
      if (rows.length === 0) return <Empty>No test marks yet.</Empty>
      const subjects = [...new Set(rows.map((m) => m.tests.subject))].sort()
      const subject = subjects.includes(chosen) ? chosen : rows.at(-1)!.tests.subject
      const own = rows.filter((m) => m.tests.subject === subject)
      const points = own.filter((m) => m.score !== null).map((m) => ({
        id: m.test_id, label: m.tests.title, date: m.tests.held_on,
        percent: percent(m.score!, m.tests.max_marks)!, detail: `${m.score} out of ${m.tests.max_marks}`,
      }))
      return (
        <div className="space-y-3">
          <Tabs label="Subject" value={subject} options={subjects.map((s) => [s, s])} onChange={setChosen} />
          {points.length > 0 && <Sheet><h3 className="mb-2">{subject} scores</h3><ScoreChart key={subject} points={points} subject={subject} /></Sheet>}
          <List>
            {[...own].reverse().map((m) => (
              <li key={m.test_id} className="flex justify-between gap-4 p-4">
                <div className="min-w-0">
                  <p className="font-semibold">{m.tests.title}</p>
                  <p className="text-base text-soft">{formatDate(m.tests.held_on)}</p>
                  {m.remark && <p className="mt-1 text-base">“{m.remark}”</p>}
                </div>
                <p className="font-display text-xl font-semibold whitespace-nowrap">
                  {m.absent ? <span className="text-soft">Absent</span> : m.score === null ? <span className="text-soft">Not marked</span> : <>{m.score}<span className="text-base font-normal text-soft"> / {m.tests.max_marks}</span></>}
                </p>
              </li>
            ))}
          </List>
        </div>
      )
    }}</Load>
  )
}

export function AttendanceCalendar({ studentId }: { studentId: string }) {
  const attendance = useAttendance(studentId)
  const [month, setMonth] = useState(monthOf(today()))
  return (
    <Load query={attendance}>{(rows) => {
      const byDate = new Map(rows.map((r) => [r.date, r.present]))
      const own = rows.filter((r) => monthOf(r.date) === month)
      const present = own.filter((r) => r.present).length
      return (
        <MonthGrid month={month} onMonth={setMonth} mark={(d) => {
          const p = byDate.get(d)
          if (p === undefined) return null
          return p ? { className: 'bg-tick-wash text-tick', label: 'Present', symbol: '✓' }
            : { className: 'bg-margin text-white font-bold', label: 'Absent', symbol: 'A' }
        }}>
          <p className="mt-3 border-t border-rule pt-3">
            {own.length ? <>Present <b>{present}</b> of <b>{own.length}</b> days ({percent(present, own.length)}%).</> : 'Attendance was not marked this month.'}
            {' '}<span className="text-base text-soft">✓ is present, A is absent.</span>
          </p>
        </MonthGrid>
      )
    }}</Load>
  )
}
