import { Link } from 'react-router'
import { Button, Dialog, Field, Form, Problem, text } from '../components/ui'
import { usePayments, useSave, type Fee } from '../lib/data'
import { formatDate, formatMonth, receiptNo, rupees, today } from '../lib/format'
import { db, ok } from '../lib/supabase'
import { METHODS } from '../Receipt'
import { confirmed } from './shared'

export function FeeDialog({ fee, studentName, onClose }: { fee: Fee; studentName: string; onClose: () => void }) {
  const payments = usePayments([fee.id])
  const pay = useSave((f: FormData) => ok(db.rpc('record_payment', {
    p_due_id: fee.id, p_amount: Number(f.get('amount')), p_paid_on: text(f, 'paid_on'), p_method: text(f, 'method'), p_note: text(f, 'note'),
  })), onClose)
  const change = useSave((f: FormData) => ok(db.from('fee_dues').update({ amount: Number(f.get('amount')), due_date: text(f, 'due_date') }).eq('id', fee.id).select()), onClose)
  const remove = useSave(() => ok(db.from('fee_dues').delete().eq('id', fee.id).select()), onClose)
  const cancel = useSave(async (id: string) => { const { error } = await db.rpc('cancel_payment', { p_payment_id: id }); if (error) throw error }, onClose)
  return (
    <Dialog title={`${studentName}, ${formatMonth(fee.month)}`} onClose={onClose}>
      {fee.balance > 0 && (
        <Form save={pay} label="Record payment" onSave={(f) => pay.mutate(f)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount received" hint={`${rupees(fee.balance)} is due`}><input name="amount" type="number" inputMode="numeric" min={1} max={fee.balance} step={1} defaultValue={fee.balance} required /></Field>
            <Field label="Received on"><input name="paid_on" type="date" max={today()} defaultValue={today()} required /></Field>
            <Field label="Paid by"><select name="method" defaultValue="upi">{Object.entries(METHODS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Note (optional)"><input name="note" maxLength={200} /></Field>
          </div>
        </Form>
      )}
      {!!payments.data?.length && (
        <div className="space-y-2 border-t border-rule pt-4">
          <h3>Payments</h3>
          {payments.data.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2">
              <Link to={`/receipt/${p.id}`} className={`text-pen underline underline-offset-4 ${p.voided_at ? 'line-through' : ''}`}>{receiptNo(p.receipt_no)}, {rupees(p.amount)}, {formatDate(p.paid_on)}</Link>
              {p.voided_at ? <span className="text-soft">Cancelled</span>
                : <Button kind="danger" disabled={cancel.isPending} onClick={() => confirmed(`Cancel receipt ${receiptNo(p.receipt_no)}? The fee will be due again.`) && cancel.mutate(p.id)}>Cancel receipt</Button>}
            </div>
          ))}
          <Problem error={cancel.error} />
        </div>
      )}
      <details className="border-t border-rule pt-4">
        <summary className="min-h-8 font-semibold text-pen">Change the fee for this month</summary>
        <div className="mt-3">
          <Form save={change} label="Save changes" onSave={(f) => change.mutate(f)}
            extra={payments.data?.length === 0 && <Button kind="danger" disabled={remove.isPending} onClick={() => confirmed('Remove this month’s fee for this student?') && remove.mutate(undefined)}>Remove this fee</Button>}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Fee amount"><input name="amount" type="number" inputMode="numeric" min={fee.paid} step={1} defaultValue={fee.amount} required /></Field>
              <Field label="Due date"><input name="due_date" type="date" defaultValue={fee.due_date} required /></Field>
            </div>
          </Form>
          <Problem error={remove.error} />
        </div>
      </details>
    </Dialog>
  )
}
