// Supabase Auth calls this with a one-time password to deliver. It sends the
// SMS through 2Factor (https://2factor.in), an Indian provider that accepts a
// code we generated ourselves. To change provider, change `sendWith2Factor`.

export type Env = { hookSecret: string; apiKey: string; template: string }

export async function handleSendSms(req: Request, env: Env, send = fetch): Promise<Response> {
  const body = await req.text()
  if (!(await isFromSupabase(req.headers, body, env.hookSecret))) {
    return failure(401, 'Invalid signature')
  }
  const { user, sms } = JSON.parse(body) as { user: { phone: string }; sms: { otp: string } }
  try {
    await sendWith2Factor(user.phone, sms.otp, env, send)
  } catch (e) {
    // The provider's reason goes to the function's log. The code never does.
    console.error('SMS not sent:', e instanceof Error ? e.message : 'unknown error')
    return failure(502, 'The SMS could not be sent. Please try again in a minute.')
  }
  return Response.json({})
}

async function sendWith2Factor(phone: string, otp: string, env: Env, send: typeof fetch) {
  const parts = [env.apiKey, 'SMS', `+${phone.replace(/^\+/, '')}`, otp]
  if (env.template) parts.push(env.template)
  let res: Response
  try {
    res = await send(`https://2factor.in/API/V1/${parts.map(encodeURIComponent).join('/')}`, {
      signal: AbortSignal.timeout(4000), // Supabase gives up on the hook after 5 seconds
    })
  } catch {
    // The original error can include the URL, and with it the key and the code.
    throw new Error('2Factor did not respond')
  }
  const result = await res.json().catch(() => null)
  if (!res.ok || result?.Status !== 'Success') {
    throw new Error(`2Factor answered ${res.status}: ${result?.Details ?? 'no details'}`)
  }
}

// Standard Webhooks signature: HMAC-SHA256 over "id.timestamp.body".
async function isFromSupabase(headers: Headers, body: string, secret: string): Promise<boolean> {
  const id = headers.get('webhook-id')
  const timestamp = headers.get('webhook-timestamp')
  const signatures = headers.get('webhook-signature')
  if (!secret || !id || !timestamp || !signatures) return false
  if (!(Math.abs(Date.now() / 1000 - Number(timestamp)) < 300)) return false

  const key = await crypto.subtle.importKey(
    'raw', decodeBase64(secret.replace(/^v1,whsec_/, '')),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'],
  )
  const message = new TextEncoder().encode(`${id}.${timestamp}.${body}`)
  for (const entry of signatures.split(' ')) {
    const [version, signature] = entry.split(',')
    if (version !== 'v1' || !signature) continue
    try {
      if (await crypto.subtle.verify('HMAC', key, decodeBase64(signature), message)) return true
    } catch { /* not base64: not a valid signature */ }
  }
  return false
}

const decodeBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

const failure = (code: number, message: string) =>
  Response.json({ error: { http_code: code, message } }, { status: code })
