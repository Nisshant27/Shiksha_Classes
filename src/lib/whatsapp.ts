import { formatDate, formatMonth, rupees } from './format'

/** Opens WhatsApp with the message typed in. With no phone, WhatsApp asks which chat or group. */
export const whatsappLink = (text: string, phone = '') =>
  `https://wa.me/${phone}?text=${encodeURIComponent(text)}`

const site = () => window.location.origin
const greet = (parent: string) => (parent ? `Hello ${parent},` : 'Hello,')
const sign = '\n\nShiksha Classes'

export function feeReminder(parent: string, student: string, dues: { month: string; balance: number; due_date: string }[]) {
  const sorted = [...dues].sort((a, b) => a.month.localeCompare(b.month))
  const total = sorted.reduce((n, d) => n + d.balance, 0)
  const detail = sorted.length === 1
    ? `${student}'s fee of ${rupees(total)} for ${formatMonth(sorted[0].month)} is pending. The due date is ${formatDate(sorted[0].due_date)}.`
    : `${student}'s fees are pending:\n${sorted.map((d) => `${formatMonth(d.month)}: ${rupees(d.balance)}`).join('\n')}\nTotal: ${rupees(total)}`
  return `${greet(parent)}\n\n${detail}\n\nIf you have already paid, please ignore this message.${sign}`
}

export const absentMessage = (parent: string, student: string, date: string) =>
  `${greet(parent)}\n\n${student} was absent from class on ${formatDate(date)}.${sign}`

export const noticeMessage = (parent: string, n: { title: string; body: string; starts_on: string | null; ends_on: string | null }) => {
  const when = n.starts_on ? `\n${formatDate(n.starts_on)}${n.ends_on && n.ends_on !== n.starts_on ? ` to ${formatDate(n.ends_on)}` : ''}` : ''
  return `${greet(parent)}\n\n*${n.title}*${when}${n.body ? `\n${n.body}` : ''}${sign}`
}

export const materialMessage = (parent: string, m: { kind: string; title: string; subject: string; due_on: string | null }) => {
  const what = m.kind === 'homework' ? 'New homework' : m.kind === 'notes' ? 'New notes' : 'New in the library'
  const due = m.due_on ? `\nTo be done by ${formatDate(m.due_on)}` : ''
  return `${greet(parent)}\n\n${what}${m.subject ? ` for ${m.subject}` : ''}: *${m.title}*${due}\n\nOpen it here: ${site()}/app/material${sign}`
}

export const inviteMessage = (parent: string, student: string) =>
  `${greet(parent)}\n\nYou can now see ${student}'s fees, attendance, marks and homework on our website. Log in with this phone number: ${site()}/login${sign}`

export const receiptMessage = (parent: string, student: string, amount: number, month: string, receipt: string) =>
  `${greet(parent)}\n\nReceived ${rupees(amount)} for ${student}'s ${formatMonth(month)} fee. Receipt number: ${receipt}. Thank you.${sign}`
