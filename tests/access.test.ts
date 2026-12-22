// Runs against a local Supabase (`npm run db:start`), through the same public
// API a browser uses, with the made-up people in supabase/seed.sql.
import { execSync } from 'node:child_process'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { beforeAll, describe, expect, it } from 'vitest'

const status = execSync('npx supabase status -o json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
const { API_URL, ANON_KEY } = JSON.parse(status.slice(status.indexOf('{'), status.lastIndexOf('}') + 1))
if (!/127\.0\.0\.1|localhost/.test(API_URL)) throw new Error('These tests only run on a local database')

const client = () => createClient(API_URL, ANON_KEY, { auth: { persistSession: false } })
async function login(phone: string) {
  const c = client()
  const sent = await c.auth.signInWithOtp({ phone })
  // A code sent less than a minute ago still works.
  if (sent.error && sent.error.code !== 'over_sms_send_rate_limit') throw sent.error
  const { error } = await c.auth.verifyOtp({ phone, token: '123456', type: 'sms' })
  if (error) throw error
  return c
}
async function rows(c: SupabaseClient, table: string, columns = '*') {
  const { data, error } = await c.from(table).select(columns)
  if (error) throw error
  return data as unknown as Record<string, any>[]
}

const ananya = '00000000-0000-4000-8000-000000000001' // class 8
const aditya = '00000000-0000-4000-8000-000000000002' // class 6, her brother
const farhan = '00000000-0000-4000-8000-000000000003' // class 8, another family
const kavya = '00000000-0000-4000-8000-000000000004' // class 10

let visitor: SupabaseClient, admin: SupabaseClient, rao: SupabaseClient, ali: SupabaseClient
beforeAll(async () => {
  visitor = client()
  admin = await login('919800000099')
  rao = await login('919800000001')
  ali = await login('919800000002')
}, 30_000)

describe('a visitor', () => {
  it.each(['admins', 'batches', 'batch_sessions', 'students', 'guardians', 'attendance', 'fee_dues',
    'fee_status', 'payments', 'tests', 'marks', 'materials', 'notices', 'enquiries', 'message_log',
  ])('cannot read %s', async (table) => {
    const { data, error } = await visitor.from(table).select('*')
    expect(error?.code).toBe('42501')
    expect(data).toBeNull()
  })

  it('can read the public details and send an enquiry, but not read enquiries back', async () => {
    expect(await rows(visitor, 'settings')).toHaveLength(1)
    const phone = `97${String(Date.now()).slice(-8)}`
    const send = () => visitor.rpc('submit_enquiry', { p_name: 'Test', p_phone: phone, p_class_level: 7, p_message: '' })
    for (let i = 0; i < 3; i++) expect((await send()).error).toBeNull()
    expect((await send()).error?.message).toMatch(/Too many/)
  })

  it('cannot get a login code for a number that is not registered', async () => {
    const { error } = await visitor.auth.signInWithOtp({ phone: '919811111111' })
    expect(error?.message).toMatch(/not registered/)
  })

  it('cannot sign up with an email', async () => {
    const { error } = await visitor.auth.signUp({ email: 'someone@example.com', password: 'a-long-password' })
    expect(error).not.toBeNull()
  })
})

describe('a parent', () => {
  it('sees exactly their own children', async () => {
    expect((await rows(rao, 'students')).map((s) => s.id).sort()).toEqual([ananya, aditya])
    expect((await rows(ali, 'students')).map((s) => s.id)).toEqual([farhan])
  })

  it.each(['attendance', 'fee_dues', 'fee_status', 'marks'])('sees only their own children in %s', async (t) => {
    const ids = new Set((await rows(ali, t, 'student_id')).map((r) => r.student_id))
    expect([...ids]).toEqual([farhan])
  })

  it('sees only their own payments', async () => {
    const own = new Set((await rows(ali, 'fee_dues', 'id')).map((d) => d.id))
    const payments = await rows(ali, 'payments')
    expect(payments.length).toBeGreaterThan(0)
    expect(payments.every((p) => own.has(p.due_id))).toBe(true)
  })

  it('sees only their own phone number, and no admin data', async () => {
    expect((await rows(ali, 'guardians')).map((g) => g.phone)).toEqual(['919800000002'])
    for (const t of ['admins', 'enquiries', 'message_log']) expect(await rows(ali, t)).toEqual([])
  })

  it('sees tests, timings, homework and notices for their child’s batch only', async () => {
    const [{ batch_id }] = await rows(ali, 'students', 'batch_id')
    for (const t of ['tests', 'batch_sessions']) {
      const seen = await rows(ali, t, 'batch_id')
      expect(seen.length).toBeGreaterThan(0)
      expect(seen.every((r) => r.batch_id === batch_id)).toBe(true)
    }
    for (const t of ['materials', 'notices']) {
      expect((await rows(ali, t, 'batch_id')).every((r) => r.batch_id === batch_id || r.batch_id === null)).toBe(true)
    }
  })

  it('cannot change anything', async () => {
    const [due] = await rows(ali, 'fee_status')
    const before = JSON.stringify(await rows(admin, 'students'))
    await ali.from('students').update({ name: 'Changed' }).eq('id', farhan)
    await ali.from('students').delete().eq('id', farhan)
    await ali.from('fee_dues').update({ amount: 0 }).eq('id', due.id)
    expect(JSON.stringify(await rows(admin, 'students'))).toBe(before)
    expect((await rows(ali, 'fee_status')).find((d) => d.id === due.id)?.amount).toBe(due.amount)

    // The way in to another family would be adding your own number to their child.
    expect((await ali.from('guardians').insert({ student_id: ananya, phone: '919800000002' })).error?.code).toBe('42501')
    expect((await ali.from('admins').insert({ phone: '919800000002', name: 'x' })).error?.code).toBe('42501')
    expect((await ali.from('payments').insert({ due_id: due.id, amount: 1, paid_on: '2026-01-01', method: 'cash' })).error?.code).toBe('42501')
  })

  it('cannot call any admin function', async () => {
    const id = crypto.randomUUID()
    const calls: [string, object][] = [
      ['admin_dashboard', {}],
      ['create_dues', { p_month: '2026-01-01', p_due_date: '2026-01-10' }],
      ['record_payment', { p_due_id: id, p_amount: 1, p_paid_on: '2026-01-01', p_method: 'cash' }],
      ['cancel_payment', { p_payment_id: id }],
      ['save_attendance', { p_batch_id: id, p_date: '2026-01-01', p_absent: [] }],
      ['clear_attendance', { p_batch_id: id, p_date: '2026-01-01' }],
      ['save_student', { p: {} }],
      ['import_students', { p_rows: [] }],
    ]
    for (const [name, args] of calls) expect((await ali.rpc(name, args)).error?.code, name).toBe('42501')
    expect((await ali.rpc('hook_before_user_created', { event: {} })).error).not.toBeNull()
    expect((await ali.rpc('am_i_admin')).data).toBe(false)
  })

  it('loses access as soon as their number is removed', async () => {
    const parent = await login('919800000003')
    expect(await rows(parent, 'students')).toHaveLength(1)
    const [row] = (await admin.from('guardians').delete().eq('student_id', kavya).select()).data!
    try {
      expect(await rows(parent, 'students')).toEqual([])
      expect(await rows(parent, 'materials')).toEqual([])
    } finally {
      await admin.from('guardians').insert(row)
    }
  })

  it('can open a file from their batch, but not one from another batch', async () => {
    const batches = await rows(admin, 'batches')
    const made: string[] = []
    const upload = async (level: number) => {
      const path = `${crypto.randomUUID()}.txt`
      const up = await admin.storage.from('materials').upload(path, new Blob(['hello'], { type: 'text/plain' }))
      expect(up.error).toBeNull()
      const { error } = await admin.from('materials').insert({
        kind: 'notes', title: 'File test', batch_id: batches.find((b) => b.class_level === level)!.id, file_path: path,
      })
      expect(error).toBeNull()
      made.push(path)
      return path
    }
    const [own, other] = [await upload(8), await upload(10)]
    try {
      expect((await ali.storage.from('materials').createSignedUrl(own, 60)).error).toBeNull()
      expect((await ali.storage.from('materials').createSignedUrl(other, 60)).error).not.toBeNull()
      expect((await ali.storage.from('materials').download(other)).error).not.toBeNull()
      expect((await visitor.storage.from('materials').download(own)).error).not.toBeNull()
      expect((await ali.storage.from('materials').upload('x.txt', new Blob(['x'], { type: 'text/plain' }))).error).not.toBeNull()
    } finally {
      await admin.storage.from('materials').remove(made)
      await admin.from('materials').delete().in('file_path', made)
    }
  })
})

describe('the admin', () => {
  it('records part payments, refuses overpayment, and can cancel', async () => {
    const [batch] = await rows(admin, 'batches')
    const save = await admin.rpc('save_student', {
      p: { name: 'Fee Test', batch_id: batch.id, monthly_fee: 1000, joined_on: '2020-01-01', guardians: [{ name: 'P', phone: '097000 00999' }] },
    })
    expect(save.error).toBeNull()
    const student_id = save.data as string
    const { data: due } = await admin.from('fee_dues').insert({ student_id, month: '2020-01-01', amount: 1000, due_date: '2020-01-10' }).select().single()
    const pay = (p_amount: number) => admin.rpc('record_payment', { p_due_id: due.id, p_amount, p_paid_on: '2020-01-05', p_method: 'upi' })
    const state = async () => (await admin.from('fee_status').select('paid, balance, status').eq('id', due.id).single()).data
    try {
      expect(await state()).toEqual({ paid: 0, balance: 1000, status: 'overdue' })
      // Two taps at the same moment must not both go through.
      const both = await Promise.all([pay(600), pay(600)])
      expect(both.filter((r) => !r.error)).toHaveLength(1)
      expect(await state()).toEqual({ paid: 600, balance: 400, status: 'overdue' })
      expect((await admin.from('fee_dues').update({ amount: 500 }).eq('id', due.id)).error?.message).toMatch(/already been paid/)
      expect((await pay(400)).error).toBeNull()
      expect((await state())?.status).toBe('paid')
      const { data: p } = await admin.from('payments').select('id').eq('due_id', due.id).eq('amount', 400).single()
      await admin.rpc('cancel_payment', { p_payment_id: p!.id })
      expect((await state())?.balance).toBe(400)
      expect((await admin.from('guardians').select('phone').eq('student_id', student_id).single()).data?.phone).toBe('919700000999')
    } finally {
      await admin.from('students').update({ active: false }).eq('id', student_id)
    }
  })

  it('creates dues once, however often it is asked', async () => {
    const args = { p_month: '2031-05-01', p_due_date: '2031-05-10' }
    const first = await admin.rpc('create_dues', args)
    expect(first.data).toBeGreaterThan(0)
    expect((await admin.rpc('create_dues', args)).data).toBe(0)
    await admin.from('fee_dues').delete().eq('month', '2031-05-01')
  })

  it('marks absentees only, and everyone else is present', async () => {
    const [{ batch_id }] = await rows(ali, 'students', 'batch_id')
    const mark = async (p_absent: string[]) => {
      const { error } = await admin.rpc('save_attendance', { p_batch_id: batch_id, p_date: '2026-11-01', p_absent })
      expect(error).toBeNull()
      const { data } = await admin.from('attendance').select('student_id, present').eq('batch_id', batch_id).eq('date', '2026-11-01')
      return data!
    }
    const first = await mark([farhan])
    expect(first.length).toBeGreaterThan(5)
    expect(first.filter((r) => !r.present).map((r) => r.student_id)).toEqual([farhan])
    expect((await mark([])).every((r) => r.present)).toBe(true)
    await admin.rpc('clear_attendance', { p_batch_id: batch_id, p_date: '2026-11-01' })
  })

  it('imports all rows or none, and skips students already there', async () => {
    const [batch] = await rows(admin, 'batches')
    const name = `Import ${Date.now()}`
    const row = (n: string, phone: string) => ({ name: n, batch_id: batch.id, guardians: [{ name: '', phone }] })
    const bad = await admin.rpc('import_students', { p_rows: [row(name, '9700000998'), row('Bad', '123')] })
    expect(bad.error?.message).toMatch(/Not a valid/)
    expect((await admin.from('students').select('id').eq('name', name)).data).toEqual([])
    const good = () => admin.rpc('import_students', { p_rows: [row(name, '9700000998')] })
    expect((await good()).data).toEqual({ added: 1, skipped: 0 })
    expect((await good()).data).toEqual({ added: 0, skipped: 1 })
    await admin.from('students').delete().eq('name', name)
  })

  it('cannot save a score above the maximum', async () => {
    const [test] = await rows(admin, 'tests')
    const { error } = await admin.from('marks').upsert({ test_id: test.id, student_id: farhan, score: test.max_marks + 1 })
    expect(error?.message).toMatch(/higher than the maximum/)
  })

  it('gets dashboard totals that match the fee records', async () => {
    const { data, error } = await admin.rpc('admin_dashboard')
    expect(error).toBeNull()
    const fees = await rows(admin, 'fee_status', 'balance, status')
    expect(data.pending).toBe(fees.reduce((n, f) => n + f.balance, 0))
    expect(data.overdue).toBe(fees.filter((f) => f.status === 'overdue').reduce((n, f) => n + f.balance, 0))
    expect(data.months).toHaveLength(6)
  })
})
