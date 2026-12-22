import { describe, expect, it } from 'vitest'
import { addMonths, formatTime, normalizePhone, rupees, timeNow, today, weekday } from './format'
import { nextClass } from './schedule'
import { parseDate, parseTable, readStudents, TEMPLATE } from './students-csv'
import { feeReminder, whatsappLink } from './whatsapp'

describe('format', () => {
  it('uses the Indian date, not the UTC one', () => {
    const lateEvening = new Date('2026-12-22T19:00:00Z') // 12:30 am on the 23rd in India
    expect(today(lateEvening)).toBe('2026-12-23')
    expect(timeNow(lateEvening)).toBe('00:30')
  })
  it('handles months, weekdays, times and money', () => {
    expect(addMonths('2026-12-01', 1)).toBe('2027-01-01')
    expect(weekday('2026-12-22')).toBe(2)
    expect(formatTime('12:05:00')).toBe('12:05 pm')
    expect(formatTime('00:30')).toBe('12:30 am')
    expect(rupees(123456)).toBe('₹1,23,456')
  })
  it('accepts the ways people write phone numbers', () => {
    for (const p of ['9800000001', '09800000001', '+91 98000 00001', '91-9800000001']) {
      expect(normalizePhone(p)).toBe('919800000001')
    }
    for (const p of ['', '12345', '1800000001', '+1 415 212 7777']) expect(normalizePhone(p)).toBeNull()
  })
})

describe('next class', () => {
  const s = (weekday: number, starts_at: string, ends_at: string) => ({ weekday, starts_at, ends_at, subject: '' })
  const sessions = [s(2, '16:00:00', '17:30:00'), s(4, '16:00:00', '17:30:00')] // Tuesday, Thursday
  it('shows today until the class ends, then the next one', () => {
    expect(nextClass(sessions, [], '2026-12-22', '17:00')?.date).toBe('2026-12-22')
    expect(nextClass(sessions, [], '2026-12-22', '17:30')?.date).toBe('2026-12-24')
  })
  it('skips holidays', () => {
    const holidays = [{ starts_on: '2026-12-24', ends_on: '2026-12-31' }]
    expect(nextClass(sessions, holidays, '2026-12-23', '10:00')?.date).toBe('2027-01-05')
  })
  it('is empty when there are no timings', () => expect(nextClass([], [], '2026-12-22', '10:00')).toBeNull())
})

describe('student import', () => {
  const batches = [
    { id: 'b6', name: 'Class 6', class_level: 6 },
    { id: 'b8a', name: '8 Morning', class_level: 8 },
    { id: 'b8b', name: '8 Evening', class_level: 8 },
  ]
  it('reads quoted commas and rows pasted from Excel', () => {
    expect(parseTable('a,b\n"x, ""y""",2\n')).toEqual([['a', 'b'], ['x, "y"', '2']])
    expect(parseTable('a\tb\r\n1,5\t2')).toEqual([['a', 'b'], ['1,5', '2']])
  })
  it('reads dates the Indian way and refuses impossible ones', () => {
    expect(parseDate('5/4/2026')).toBe('2026-04-05')
    expect(parseDate('31/02/2026')).toBeNull()
  })
  it('turns good rows into students', () => {
    const { rows, problem } = readStudents(`${TEMPLATE}Asha,6th,Ravi,98000 00001,,,ABC School,"₹1,200",05/04/2026\n`, batches, ['Maths'])
    expect(problem).toBeNull()
    expect(rows[0].student).toEqual({
      name: 'Asha', batch_id: 'b6', class_level: 6, school: 'ABC School', subjects: ['Maths'],
      monthly_fee: 1200, joined_on: '2026-04-05', guardians: [{ name: 'Ravi', phone: '919800000001' }],
    })
  })
  it('explains what is wrong instead of guessing', () => {
    const { rows } = readStudents(`${TEMPLATE}Asha,8,Ravi,123\n`, batches, [])
    expect(rows[0].student).toBeNull()
    expect(rows[0].error).toBe('no batch called "8"; "123" is not a mobile number')
    expect(readStudents('Name,Phone\nx,y', batches, []).problem).toMatch(/Student name, Batch, Parent phone/)
  })
})

describe('whatsapp', () => {
  it('adds up several months and escapes the text', () => {
    const text = feeReminder('Ravi', 'Asha', [
      { month: '2026-12-01', balance: 800, due_date: '2026-12-10' },
      { month: '2026-11-01', balance: 300, due_date: '2026-11-10' },
    ])
    expect(text).toContain('November 2026: ₹300\nDecember 2026: ₹800\nTotal: ₹1,100')
    expect(whatsappLink('a & b?', '919800000001')).toBe('https://wa.me/919800000001?text=a%20%26%20b%3F')
  })
})
