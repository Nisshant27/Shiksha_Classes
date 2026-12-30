import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Logo } from './components/Logo'
import { buttonClass, Field, Form, Sheet, text } from './components/ui'
import { useSettings } from './lib/data'
import { CLASS_LEVELS, formatPhone, normalizePhone } from './lib/format'
import { db } from './lib/supabase'
import { whatsappLink } from './lib/whatsapp'

export function PublicPage() {
  const s = useSettings().data
  const subjects = s?.subjects ?? ['English', 'Hindi', 'Maths', 'Science', 'SST']
  return (
    <>
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Logo className="h-12 text-pen sm:h-16" />
        <Link to="/login" className={buttonClass('plain')}>Parent login</Link>
      </header>
      <main>
        <div className="bg-pen text-white">
          <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 sm:py-20 md:grid-cols-[1.2fr_1fr]">
            <div>
              <h1 className="text-4xl sm:text-[3.4rem]">Tuition for classes 6&nbsp;to&nbsp;11</h1>
              {s?.tagline && <p className="mt-4 text-xl">{s.tagline}</p>}
              <a href="#enquiry" className={`${buttonClass('sun')} mt-7`}>Ask about admission</a>
            </div>
            <dl className="rounded-xl bg-sheet px-6 py-3 text-ink">
              {[['Classes', '6, 7, 8, 9, 10 and 11'], ['Subjects', subjects.join(', ')],
                ...(s?.phone ? [['Phone', formatPhone(s.phone)]] : [])].map(([k, v]) => (
                <div key={k} className="border-b border-rule py-3 last:border-0">
                  <dt className="text-base text-soft">{k}</dt><dd className="text-lg font-bold text-pen">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="mx-auto max-w-5xl space-y-14 px-4 py-14">
          {s?.about && <section className="max-w-2xl space-y-3"><h2 className="text-3xl text-pen">About the classes</h2><p className="text-lg whitespace-pre-line">{s.about}</p></section>}
          <section className="max-w-2xl space-y-3">
            <h2 className="text-3xl text-pen">For parents</h2>
            <p className="text-lg">Log in with your phone number to see your child’s fees, attendance, test marks, homework and class timings.</p>
            <Link to="/login" className={buttonClass('plain')}>Parent login</Link>
          </section>
          <section id="enquiry" className="grid gap-8 md:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-3xl text-pen">Ask about admission</h2>
              <p className="text-lg">Leave your number and we will call you back.</p>
              {s && (s.phone || s.email || s.address) && (
                <address className="space-y-2 not-italic">
                  {s.phone && <p><a className="text-pen underline underline-offset-4" href={`tel:+${s.phone}`}>Call {formatPhone(s.phone)}</a></p>}
                  {s.phone && <p><a className="text-pen underline underline-offset-4" target="_blank" rel="noreferrer" href={whatsappLink('Hello, I would like to ask about admission.', s.phone)}>Message us on WhatsApp</a></p>}
                  {s.email && <p><a className="text-pen underline underline-offset-4" href={`mailto:${s.email}`}>{s.email}</a></p>}
                  {s.address && <p className="whitespace-pre-line">{s.address}</p>}
                </address>
              )}
            </div>
            <Enquiry />
          </section>
        </div>
      </main>
    </>
  )
}

function Enquiry() {
  const send = useMutation({
    mutationFn: async (f: FormData) => {
      if (text(f, 'website')) return // only bots fill this in: people cannot see it
      const phone = normalizePhone(text(f, 'phone'))
      if (!phone) throw new Error('Enter a 10-digit mobile number.')
      const { error } = await db.rpc('submit_enquiry', {
        p_name: text(f, 'name'), p_phone: phone, p_class_level: Number(f.get('class')), p_message: text(f, 'message'),
      })
      if (error) throw error
    },
  })
  if (send.isSuccess) return <Sheet><p role="status" className="text-lg font-semibold">Thank you. We have your enquiry and will call you back.</p></Sheet>
  return (
    <Sheet>
      <Form save={send} label="Send enquiry" onSave={(f) => send.mutate(f)}>
        <Field label="Your name"><input name="name" required maxLength={120} autoComplete="name" /></Field>
        <Field label="Mobile number"><input name="phone" type="tel" required autoComplete="tel-national" /></Field>
        <Field label="Child’s class"><select name="class" required>{CLASS_LEVELS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></Field>
        <Field label="Message (optional)"><textarea name="message" maxLength={1000} /></Field>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      </Form>
    </Sheet>
  )
}
