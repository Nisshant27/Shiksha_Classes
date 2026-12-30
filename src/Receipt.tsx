import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { Button, buttonClass, Load } from './components/ui'
import { Logo } from './components/Logo'
import { useSettings, type Payment } from './lib/data'
import { formatDate, formatMonth, formatPhone, receiptNo, rupees } from './lib/format'
import { useIsAdmin } from './lib/session'
import { db, ok } from './lib/supabase'
import { receiptMessage, whatsappLink } from './lib/whatsapp'

type Full = Payment & { fee_dues: { month: string; students: { id: string; name: string; batches: { name: string }; guardians: { name: string; phone: string; position: number }[] } } }
export const METHODS: Record<string, string> = { cash: 'Cash', upi: 'UPI', bank: 'Bank transfer', cheque: 'Cheque' }

export function Receipt() {
  const { id = '' } = useParams()
  const settings = useSettings().data
  const isAdmin = useIsAdmin().data
  const receipt = useQuery({
    queryKey: ['receipt', id],
    queryFn: () => ok(db.from('payments')
      .select('*, fee_dues(month, students(id, name, batches(name), guardians(name, phone, position)))').eq('id', id).single()) as unknown as Promise<Full>,
  })
  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-8">
      <Load query={receipt}>{(p) => {
        const student = p.fee_dues.students
        const parent = [...student.guardians].sort((a, b) => a.position - b.position)[0]
        const rows = [
          ['Receipt number', receiptNo(p.receipt_no)], ['Date', formatDate(p.paid_on)], ['Student', student.name],
          ['Batch', student.batches.name], ['Fee for', formatMonth(p.fee_dues.month)], ['Paid by', METHODS[p.method]], ...(p.note ? [['Note', p.note]] : []),
        ]
        return <>
          <div className="no-print flex flex-wrap gap-2">
            <Link to={isAdmin ? `/admin/students/${student.id}` : '/app/fees'} className={buttonClass('quiet')}>‹ Back</Link>
            <Button onClick={() => window.print()}>Print or save as PDF</Button>
            {isAdmin && !p.voided_at && parent && (
              <a className={buttonClass('plain')} target="_blank" rel="noreferrer"
                href={whatsappLink(receiptMessage(parent.name, student.name, p.amount, p.fee_dues.month, receiptNo(p.receipt_no)), parent.phone)}>Send on WhatsApp</a>
            )}
          </div>
          <article className="rounded-lg border-2 border-pen bg-sheet p-6">
            <header className="border-b-2 border-pen pb-4">
              <Logo className="mb-2 h-14 text-pen" />
              {settings?.address && <p className="text-base whitespace-pre-line text-soft">{settings.address}</p>}
              {settings?.phone && <p className="text-base text-soft">{formatPhone(settings.phone)}</p>}
            </header>
            <h1 className="mt-4 text-2xl">{p.voided_at ? 'Cancelled receipt' : 'Fee receipt'}</h1>
            {p.voided_at && <p className="mt-2 rounded bg-margin-wash px-3 py-2 font-semibold text-margin">This receipt was cancelled and is not valid.</p>}
            <dl className="mt-3">{rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 border-b border-rule py-2"><dt className="text-soft">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
            ))}</dl>
            <p className={`mt-4 flex items-baseline justify-between ${p.voided_at ? 'line-through' : ''}`}><span>Amount received</span><b className="font-display text-3xl">{rupees(p.amount)}</b></p>
          </article>
        </>
      }}</Load>
    </main>
  )
}
