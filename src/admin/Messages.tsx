import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { buttonClass, Empty, List, Load, Page, Problem, Tabs, Tag } from '../components/ui'
import { useFees, useMaterials, useNotices, useSave, useStudents, type Student } from '../lib/data'
import { dateOfTimestamp, formatDate, formatPhone, monthOf, rupees, today } from '../lib/format'
import { all, db, ok } from '../lib/supabase'
import { absentMessage, feeReminder, inviteMessage, materialMessage, noticeMessage, whatsappLink } from '../lib/whatsapp'
import { BatchSelect } from './shared'

type About = 'fees' | 'notice' | 'material' | 'absent' | 'invite'
type Message = { student: Student; note: string; text: (parent: string) => string }

/** Ready-written messages. Mom taps one parent at a time and WhatsApp opens with the words filled in. */
export function Messages() {
  const [params, setParams] = useSearchParams()
  const about = (params.get('about') ?? 'fees') as About
  const batch = params.get('batch') ?? '', id = params.get('id') ?? '', date = params.get('date') ?? today()
  const set = (change: Record<string, string>) => setParams((p) => { for (const [k, v] of Object.entries(change)) if (v) p.set(k, v); else p.delete(k); return p }, { replace: true })

  const students = useStudents(), unpaid = useFees({ unpaid: true }), notices = useNotices(), materials = useMaterials()
  const absentees = useQuery({ queryKey: ['absentees', date], enabled: about === 'absent', queryFn: () => ok(db.from('attendance').select('student_id').eq('date', date).eq('present', false)) })

  const active = (students.data ?? []).filter((s) => s.active)
  let topic = '', messages: Message[] = [], group = ''
  if (about === 'fees') {
    topic = `fees:${monthOf(today())}`
    messages = (students.data ?? []).flatMap((student) => {
      const owed = (unpaid.data ?? []).filter((f) => f.student_id === student.id)
      if (owed.length === 0) return []
      const late = owed.some((f) => f.status === 'overdue')
      return [{ student, note: `${rupees(owed.reduce((n, f) => n + f.balance, 0))} ${late ? 'overdue' : 'pending'}`, text: (p: string) => feeReminder(p, student.name, owed) }]
    })
  } else if (about === 'absent') {
    topic = `absent:${date}`
    const out = new Set(absentees.data?.map((a) => a.student_id))
    messages = active.filter((s) => out.has(s.id)).map((student) => ({ student, note: 'Absent', text: (p) => absentMessage(p, student.name, date) }))
  } else if (about === 'invite') {
    topic = 'invite'
    messages = active.map((student) => ({ student, note: '', text: (p) => inviteMessage(p, student.name) }))
  } else if (about === 'notice') {
    const n = notices.data?.find((x) => x.id === id)
    if (n) {
      topic = `notice:${n.id}`
      group = noticeMessage('', n)
      messages = active.filter((s) => !n.batch_id || s.batch_id === n.batch_id).map((student) => ({ student, note: '', text: (p) => noticeMessage(p, n) }))
    }
  } else {
    const m = materials.data?.find((x) => x.id === id)
    if (m) {
      topic = `material:${m.id}`
      group = materialMessage('', m)
      messages = active.filter((s) => (m.kind === 'library' ? !m.class_level || s.class_level === m.class_level : s.batch_id === m.batch_id)).map((student) => ({ student, note: '', text: (p) => materialMessage(p, m) }))
    }
  }
  const list = messages.filter((m) => !batch || m.student.batch_id === batch)

  const log = useQuery({ queryKey: ['message-log', topic], enabled: !!topic, queryFn: () => all((a, b) => db.from('message_log').select('student_id, opened_at').eq('topic', topic).order('student_id').range(a, b)) })
  const opened = new Map(log.data?.map((l) => [l.student_id, l.opened_at]))
  const mark = useSave((student_id: string) => ok(db.from('message_log').upsert({ topic, student_id, opened_at: new Date().toISOString() }).select()))
  const source = { fees: unpaid, absent: absentees, invite: students, notice: notices, material: materials }[about] as typeof students

  return (
    <Page title="WhatsApp messages">
      <p>Tap a parent and WhatsApp opens with the message ready. Press send there, then come back for the next one.</p>
      <Tabs<About> label="About" value={about} onChange={(v) => setParams({ about: v }, { replace: true })}
        options={[['fees', 'Fee reminders'], ['notice', 'Notice'], ['material', 'Homework or notes'], ['absent', 'Absent'], ['invite', 'Login invite']]} />
      <div className="flex flex-wrap gap-3">
        {about === 'notice' && <select aria-label="Notice" className="field sm:w-96" value={id} onChange={(e) => set({ id: e.target.value })}><option value="">Choose a notice</option>{notices.data?.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}</select>}
        {about === 'material' && <select aria-label="Material" className="field sm:w-96" value={id} onChange={(e) => set({ id: e.target.value })}><option value="">Choose homework, notes or a book</option>{materials.data?.map((m) => <option key={m.id} value={m.id}>{m.title}{m.subject && ` (${m.subject})`}</option>)}</select>}
        {about === 'absent' && <input type="date" aria-label="Date" className="field w-auto" max={today()} value={date} onChange={(e) => e.target.value && set({ date: e.target.value })} />}
        <BatchSelect value={batch} all="All batches" onChange={(b) => set({ batch: b })} />
      </div>
      {group && <p><a className={buttonClass()} target="_blank" rel="noreferrer" href={whatsappLink(group)}>Send once to a WhatsApp group</a></p>}
      <Problem error={mark.error} />
      <Load query={students}>{() => <Load query={source}>{() => {
        if (!topic) return <Empty>Choose what to tell parents about.</Empty>
        if (list.length === 0) return <Empty>{about === 'fees' ? 'No fees are pending.' : about === 'absent' ? 'Nobody was marked absent on this date.' : 'There are no students to message.'}</Empty>
        return <>
          <p aria-live="polite" className="font-semibold">{list.filter((m) => opened.has(m.student.id)).length} of {list.length} opened</p>
          <List>{list.map(({ student: s, note, text }) => {
            const g = s.guardians[0], when = opened.get(s.id)
            return <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
              <div><p className="font-semibold">{s.name}{note && <span className="font-normal text-soft">, {note}</span>}</p>
                <p className="text-base text-soft">{s.batches.name}{g && `, ${g.name || 'Parent'}, ${formatPhone(g.phone)}`}</p></div>
              <div className="flex items-center gap-2">
                {when && <Tag tone="good">✓ {dateOfTimestamp(when) === today() ? 'Today' : formatDate(dateOfTimestamp(when))}</Tag>}
                {g ? <a className={buttonClass(when ? 'plain' : 'main')} target="_blank" rel="noreferrer" href={whatsappLink(text(g.name), g.phone)} onClick={() => mark.mutate(s.id)}>{when ? 'Open again' : 'Open WhatsApp'}</a> : <span className="text-margin">No phone number</span>}
              </div>
            </li>
          })}</List>
        </>
      }}</Load>}</Load>
    </Page>
  )
}
