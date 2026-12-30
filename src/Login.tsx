import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { Logo } from './components/Logo'
import { Button, Field, Form, Problem, text } from './components/ui'
import { useMutation } from '@tanstack/react-query'
import { formatPhone, normalizePhone } from './lib/format'
import { useIsAdmin, useSession } from './lib/session'
import { db } from './lib/supabase'

const WAIT = 60 // Supabase sends one code a minute to a number

export function Login() {
  const session = useSession()
  const isAdmin = useIsAdmin()
  const [phone, setPhone] = useState('')
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const send = useMutation({
    mutationFn: async (raw: string) => {
      const p = normalizePhone(raw)
      if (!p) throw new Error('Enter a 10-digit mobile number.')
      const { error } = await db.auth.signInWithOtp({ phone: p })
      // This number was sent a code moments ago, and that code still works, so ask for it.
      const secondsLeft = error?.code === 'over_sms_send_rate_limit' && error.message.match(/after (\d+) second/)
      if (secondsLeft) return { phone: p, wait: Number(secondsLeft[1]) }
      if (error?.code === 'over_sms_send_rate_limit') throw new Error('Too many people are logging in right now. Please try again in an hour.')
      if (error) throw error
      return { phone: p, wait: WAIT }
    },
    onSuccess: (sent) => { setPhone(sent.phone); setWait(sent.wait) },
  })
  const check = useMutation({
    mutationFn: async (token: string) => {
      const { error } = await db.auth.verifyOtp({ phone, token: token.replace(/\D/g, ''), type: 'sms' })
      if (error?.code === 'otp_expired') throw new Error('That code is wrong or has expired. Check it, or ask for a new one.')
      if (error) throw error
    },
  })

  if (session && isAdmin.data !== undefined) return <Navigate to={isAdmin.data ? '/admin' : '/app'} replace />
  return (
    <div className="min-h-dvh">
      <header className="bg-pen px-4 pt-10 pb-28 text-white">
        <Link to="/" className="mx-auto block w-fit"><Logo className="h-16 sm:h-20" /></Link>
      </header>
      <main className="mx-auto -mt-16 max-w-md px-4 pb-10">
        <div className="rounded-xl border border-rule bg-sheet p-6 shadow-lg">
          <h1 className="mb-6 text-3xl text-pen">{phone ? 'Enter the code' : 'Log in'}</h1>
          <Problem error={isAdmin.error} />
          {!phone ? (
            <Form key="phone" save={send} label={send.isPending ? 'Sending…' : 'Send code'} onSave={(f) => send.mutate(text(f, 'phone'))}>
              <Field label="Mobile number" hint="Use the number you gave to Shiksha Classes. We will send a 6-digit code by SMS.">
                <input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required autoFocus />
              </Field>
            </Form>
          ) : (
            <Form key="code" save={check} label="Log in" onSave={(f) => check.mutate(text(f, 'code'))}>
              <Field label="6-digit code" hint={`Sent to ${formatPhone(phone)}`}>
                <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required autoFocus className="text-2xl tracking-[0.3em]" />
              </Field>
              <Problem error={send.error} />
              <div className="flex flex-wrap gap-2">
                <Button kind="quiet" disabled={wait > 0 || send.isPending} onClick={() => send.mutate(phone)}>
                  {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
                </Button>
                <Button kind="quiet" onClick={() => { setPhone(''); check.reset(); send.reset() }}>Change number</Button>
              </div>
            </Form>
          )}
        </div>
      </main>
    </div>
  )
}
