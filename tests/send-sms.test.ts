import { createHmac } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { handleSendSms } from '../supabase/functions/send-sms/handler'

const key = Buffer.from('a-test-secret-that-is-long-enough')
const env = { hookSecret: `v1,whsec_${key.toString('base64')}`, apiKey: 'KEY', template: '' }
const body = JSON.stringify({ user: { phone: '919800000001' }, sms: { otp: '654321' } })

function request(opts: { body?: string; age?: number; signature?: string } = {}) {
  const ts = Math.floor(Date.now() / 1000) - (opts.age ?? 0)
  const sig = createHmac('sha256', key).update(`msg_1.${ts}.${body}`).digest('base64')
  return new Request('http://local/', {
    method: 'POST',
    body: opts.body ?? body,
    headers: {
      'webhook-id': 'msg_1', 'webhook-timestamp': String(ts),
      'webhook-signature': opts.signature ?? `v1,${sig}`,
    },
  })
}
const ok = () => vi.fn(async (_url: string | URL | Request) => Response.json({ Status: 'Success', Details: 'x' }))

describe('send-sms hook', () => {
  it('sends the code to the parent', async () => {
    const send = ok()
    expect((await handleSendSms(request(), env, send)).status).toBe(200)
    expect(send.mock.calls[0][0]).toBe('https://2factor.in/API/V1/KEY/SMS/%2B919800000001/654321')
  })

  it.each([
    ['a changed body', { body: body.replace('919800000001', '919800000002') }],
    ['an old request', { age: 3600 }],
    ['a wrong signature', { signature: 'v1,AAAA' }],
    ['a malformed signature', { signature: 'v1,%%%' }],
  ])('refuses %s without sending', async (_name, opts) => {
    const send = ok()
    expect((await handleSendSms(request(opts), env, send)).status).toBe(401)
    expect(send).not.toHaveBeenCalled()
  })

  it('reports a provider failure without logging the code or the key', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const down = vi.fn(async () => { throw new Error('fetch failed: https://2factor.in/API/V1/KEY/SMS/x/654321') })
    const res = await handleSendSms(request(), env, down)
    expect(res.status).toBe(502)
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/654321|KEY/)
    log.mockRestore()
  })
})
