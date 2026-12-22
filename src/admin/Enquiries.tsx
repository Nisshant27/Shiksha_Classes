import { useQuery } from '@tanstack/react-query'
import { Button, buttonClass, Empty, LinkButton, List, Load, Page, Problem, Tag } from '../components/ui'
import { useSave } from '../lib/data'
import { dateOfTimestamp, formatDate, formatPhone } from '../lib/format'
import { all, db, ok } from '../lib/supabase'
import { whatsappLink } from '../lib/whatsapp'
import { confirmed } from './shared'

const STATUS: Record<string, { name: string; tone: 'bad' | 'wait' | 'good' }> = { new: { name: 'New', tone: 'bad' }, contacted: { name: 'Contacted', tone: 'wait' }, closed: { name: 'Closed', tone: 'good' } }

export function Enquiries() {
  const enquiries = useQuery({ queryKey: ['enquiries'], queryFn: () => all((a, b) => db.from('enquiries').select('*').order('created_at', { ascending: false }).order('id').range(a, b)) })
  const move = useSave(({ id, status }: { id: string; status: string }) => ok(db.from('enquiries').update({ status }).eq('id', id).select()))
  const remove = useSave((id: string) => ok(db.from('enquiries').delete().eq('id', id).select()))
  return (
    <Page title="Enquiries">
      <Problem error={move.error ?? remove.error} />
      <Load query={enquiries}>{(rows) => rows.length === 0 ? <Empty>No enquiries yet. They come from the form on your public page.</Empty> : <List>{rows.map((e) => (
        <li key={e.id} className="space-y-2 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><p className="font-semibold">{e.name}</p><p className="text-base text-soft">{e.class_level && `Class ${e.class_level}, `}{formatDate(dateOfTimestamp(e.created_at))}</p></div>
            <Tag tone={STATUS[e.status].tone}>{STATUS[e.status].name}</Tag>
          </div>
          {e.message && <p className="whitespace-pre-line wrap-anywhere">{e.message}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <a className={buttonClass('plain')} href={`tel:+${e.phone}`}>Call {formatPhone(e.phone)}</a>
            <a className={buttonClass('plain')} target="_blank" rel="noreferrer" href={whatsappLink(`Hello ${e.name}, thank you for asking about Shiksha Classes.`, e.phone)}>WhatsApp</a>
            {e.status !== 'closed' && <LinkButton kind="quiet" to={`/admin/students/new?${new URLSearchParams({ parent: e.name, phone: e.phone })}`}>Add as student</LinkButton>}
            {e.status === 'new' && <Button kind="quiet" onClick={() => move.mutate({ id: e.id, status: 'contacted' })}>Mark contacted</Button>}
            {e.status !== 'closed' ? <Button kind="quiet" onClick={() => move.mutate({ id: e.id, status: 'closed' })}>Close</Button>
              : <Button kind="danger" onClick={() => confirmed('Delete this enquiry?') && remove.mutate(e.id)}>Delete</Button>}
          </div>
        </li>
      ))}</List>}</Load>
    </Page>
  )
}
