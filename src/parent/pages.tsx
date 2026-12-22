import { useState } from 'react'
import { Link } from 'react-router'
import { Calendar } from '../components/Calendar'
import { MaterialItem } from '../components/MaterialItem'
import { AttendanceCalendar, FeeHistory, Progress } from '../components/student-views'
import { Empty, FeeTag, List, Load, Page, Section, Stat, Tabs, Tag } from '../components/ui'
import { useAttendance, useBatches, useFees, useMarks, useMaterials, useNotices } from '../lib/data'
import { addDays, dateOfTimestamp, formatDate, formatDay, formatMonth, formatTime, monthOf, percent, rupees, timeNow, today, WEEKDAYS } from '../lib/format'
import { nextClass } from '../lib/schedule'
import { useChild } from './Layout'

const seeAll = 'inline-flex min-h-11 items-center text-pen underline underline-offset-4'

export function ParentHome() {
  const child = useChild()
  const fees = useFees({ student: child.id }), batches = useBatches(), notices = useNotices()
  const attendance = useAttendance(child.id), marks = useMarks(child.id), materials = useMaterials()

  const batch = batches.data?.find((b) => b.id === child.batch_id)
  const sessions = [...(batch?.batch_sessions ?? [])].sort((a, b) => a.weekday - b.weekday || a.starts_at.localeCompare(b.starts_at))
  const mine = (id: string | null) => id === null || id === child.batch_id
  const next = nextClass(sessions, (notices.data ?? []).filter((n) => n.kind === 'holiday' && mine(n.batch_id)), today(), timeNow())
  const owed = fees.data?.reduce((n, f) => n + f.balance, 0) ?? 0
  const worst = fees.data?.filter((f) => f.balance > 0).sort((a, b) => a.due_date.localeCompare(b.due_date))[0]
  const thisMonth = attendance.data?.filter((a) => monthOf(a.date) === monthOf(today())) ?? []
  const present = thisMonth.filter((a) => a.present).length
  const last = marks.data?.findLast((m) => m.score !== null)
  const weekAgo = addDays(today(), -7)
  const fresh = materials.data?.filter((m) => m.kind !== 'library' ? m.batch_id === child.batch_id && dateOfTimestamp(m.created_at) >= weekAgo
    : dateOfTimestamp(m.created_at) >= weekAgo && (m.class_level === null || m.class_level === child.class_level)).slice(0, 3)
  const news = notices.data?.filter((n) => mine(n.batch_id) && (n.ends_on ?? n.starts_on ?? addDays(dateOfTimestamp(n.created_at), 14)) >= today()).slice(0, 3)

  return (
    <div className="space-y-8">
      {/* The label from the front of an exercise book. */}
      <div className="rounded-lg border-2 border-pen bg-sheet p-5">
        <h1 className="text-3xl">{child.name}</h1>
        <p className="mt-1 text-soft">{child.batches.name}{child.school && `, ${child.school}`}</p>
        <div className="mt-4 border-t border-pen/40 pt-3">
          <p className="text-base text-soft">Next class</p>
          <p className="text-lg font-semibold">
            {next ? <>{next.daysAway === 0 ? 'Today' : next.daysAway === 1 ? 'Tomorrow' : formatDay(next.date)}, {formatTime(next.session.starts_at)} to {formatTime(next.session.ends_at)}{next.session.subject && `, ${next.session.subject}`}</>
              : batches.data && notices.data ? 'No class timings have been added yet' : '…'}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat to="/app/fees" label="Fees to pay" value={fees.data ? rupees(owed) : '…'} bad={worst?.status === 'overdue'}
          note={worst ? <><FeeTag status={worst.status} /> <span>Due {formatDate(worst.due_date)}</span></> : fees.data && 'Nothing to pay'} />
        <Stat to="/app/progress" label={`Attendance in ${formatMonth(today()).split(' ')[0]}`} value={attendance.data ? thisMonth.length ? `${percent(present, thisMonth.length)}%` : '–' : '…'}
          note={thisMonth.length ? `${present} of ${thisMonth.length} days` : 'Not marked yet'} />
        <Stat to="/app/progress" label="Latest marks" value={last ? `${last.score} / ${last.tests.max_marks}` : marks.data ? '–' : '…'}
          note={last ? `${last.tests.subject}, ${last.tests.title}` : 'No tests yet'} />
      </div>

      <Section title="Notices">
        {!news?.length ? <Empty>No new notices.</Empty> : (
          <List>{news.map((n) => <li key={n.id} className="p-4"><p className="font-semibold">{n.title}</p>
            {n.starts_on && <p className="text-base text-soft">{formatDay(n.starts_on)}{n.ends_on && n.ends_on !== n.starts_on && ` to ${formatDay(n.ends_on)}`}</p>}
            {n.body && <p className="whitespace-pre-line">{n.body}</p>}</li>)}</List>
        )}
        <Link to="/app/notices" className={seeAll}>All notices and calendar</Link>
      </Section>
      <Section title="New this week">
        {!fresh?.length ? <Empty>No new homework or notes this week.</Empty> : <List>{fresh.map((m) => <MaterialItem key={m.id} item={m} />)}</List>}
        <Link to="/app/material" className={seeAll}>All homework, notes and books</Link>
      </Section>
      <Section title="Class timings">
        {sessions.length === 0 ? <Empty>No class timings have been added yet.</Empty> : (
          <List>{sessions.map((x) => (
            <li key={x.id} className="flex flex-wrap justify-between gap-x-4 px-4 py-2.5">
              <span className="font-semibold">{WEEKDAYS[x.weekday]}{x.subject && <span className="font-normal text-soft">, {x.subject}</span>}</span>
              <span>{formatTime(x.starts_at)} to {formatTime(x.ends_at)}</span>
            </li>
          ))}</List>
        )}
      </Section>
    </div>
  )
}

export const ParentFees = () => <Page title="Fees"><FeeHistory studentId={useChild().id} /></Page>

export function ParentProgress() {
  const { id } = useChild()
  return <Page title="Progress"><Section title="Test marks"><Progress studentId={id} /></Section><Section title="Attendance"><AttendanceCalendar studentId={id} /></Section></Page>
}

export function ParentMaterial() {
  const child = useChild()
  const materials = useMaterials()
  const [kind, setKind] = useState<'homework' | 'notes' | 'library'>('homework')
  const [level, setLevel] = useState(String(child.class_level))
  const [subject, setSubject] = useState('')
  return (
    <Page title="Material">
      <Tabs label="Kind of material" value={kind} onChange={(k) => { setKind(k); setSubject('') }} options={[['homework', 'Homework'], ['notes', 'Notes'], ['library', 'Library']]} />
      <Load query={materials}>{(rows) => {
        const list = rows.filter((m) => m.kind === kind && (kind !== 'library' ? m.batch_id === child.batch_id : !level || m.class_level === null || m.class_level === Number(level)))
        const subjects = [...new Set(list.map((m) => m.subject).filter(Boolean))].sort()
        const levels = [...new Set(rows.flatMap((m) => (m.kind === 'library' && m.class_level) || []))].sort((a, b) => a - b)
        const shown = list.filter((m) => !subject || m.subject === subject)
        return <>
          <div className="flex flex-wrap gap-3">
            {kind === 'library' && levels.length > 0 && (
              <select aria-label="Class" className="field w-auto" value={level} onChange={(e) => { setLevel(e.target.value); setSubject('') }}>
                <option value="">All classes</option>{[...new Set([...levels, child.class_level])].sort((a, b) => a - b).map((l) => <option key={l} value={l}>Class {l}</option>)}
              </select>
            )}
            {subjects.length > 1 && (
              <select aria-label="Subject" className="field w-auto" value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option value="">All subjects</option>{subjects.map((s) => <option key={s}>{s}</option>)}
              </select>
            )}
          </div>
          {shown.length === 0 ? <Empty>{kind === 'homework' ? 'No homework yet.' : kind === 'notes' ? 'No notes yet.' : 'No books here yet.'}</Empty>
            : <List>{shown.map((m) => <MaterialItem key={m.id} item={m} where={kind === 'library' ? (m.class_level ? `Class ${m.class_level}` : 'All classes') : undefined} />)}</List>}
        </>
      }}</Load>
    </Page>
  )
}

export function ParentNotices() {
  const child = useChild()
  const notices = useNotices()
  return (
    <Page title="Notices and calendar">
      <Calendar batches={[child.batch_id]} />
      <Section title="All notices">
        <Load query={notices}>{(rows) => {
          const list = rows.filter((n) => n.batch_id === null || n.batch_id === child.batch_id)
          return list.length === 0 ? <Empty>No notices yet.</Empty> : <List>{list.map((n) => (
            <li key={n.id} className="space-y-1 p-4">
              <div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{n.title}</p>{n.kind === 'holiday' && <Tag tone="good">Holiday</Tag>}</div>
              {n.body && <p className="whitespace-pre-line">{n.body}</p>}
              <p className="text-base text-soft">Posted {formatDate(dateOfTimestamp(n.created_at))}</p>
            </li>
          ))}</List>
        }}</Load>
      </Section>
    </Page>
  )
}
