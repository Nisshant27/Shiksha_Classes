// Dates are plain 'YYYY-MM-DD' strings in Indian time everywhere, whatever the
// phone's own time zone is.

const IST = 'Asia/Kolkata'
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const CLASS_LEVELS = [6, 7, 8, 9, 10, 11]

export const today = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: IST })
export const timeNow = (now = new Date()) =>
  now.toLocaleTimeString('en-GB', { timeZone: IST, hour: '2-digit', minute: '2-digit' })

const asUtc = (date: string) => new Date(`${date}T00:00:00Z`)
export const addDays = (date: string, n: number) => {
  const d = asUtc(date)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const weekday = (date: string) => asUtc(date).getUTCDay()
export const monthOf = (date: string) => `${date.slice(0, 7)}-01`
export const addMonths = (month: string, n: number) => {
  const d = asUtc(month)
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 10)
}

const show = (date: string, opts: Intl.DateTimeFormatOptions) =>
  asUtc(date).toLocaleDateString('en-IN', { timeZone: 'UTC', ...opts })
export const formatDate = (date: string) => show(date, { day: 'numeric', month: 'short', year: 'numeric' })
export const formatDay = (date: string) => show(date, { weekday: 'short', day: 'numeric', month: 'short' })
export const formatMonth = (date: string) => show(date, { month: 'long', year: 'numeric' })
export const formatShortMonth = (date: string) => show(date, { month: 'short' })
export const dateOfTimestamp = (ts: string) => today(new Date(ts))

export function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`
export const percent = (part: number, whole: number) => (whole ? Math.round((100 * part) / whole) : null)
export const receiptNo = (n: number) => `SC-${String(n).padStart(5, '0')}`

export function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Digits with 91 in front, as the database keeps it, or null if it is not an Indian mobile number. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, '')
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  if (d.length === 10) d = `91${d}`
  return /^91[6-9]\d{9}$/.test(d) ? d : null
}
export const formatPhone = (phone: string) => `+91 ${phone.slice(2, 7)} ${phone.slice(7)}`
