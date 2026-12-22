import { normalizePhone } from './format'

export const TEMPLATE = 'Student name,Batch,Parent name,Parent phone,Second parent name,Second parent phone,School,Monthly fee,Joined on\n'

type Batch = { id: string; name: string; class_level: number }
export type ImportRow = {
  line: number
  name: string
  batch: string
  error: string | null
  student: Record<string, unknown> | null
}

/** Reads comma or tab separated text, so rows can also be pasted straight from Excel. */
export function parseTable(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const sep = src.split('\n', 1)[0].includes('\t') ? '\t' : ','
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  const endCell = () => { row.push(cell.trim()); cell = '' }
  const endRow = () => { endCell(); rows.push(row); row = [] }
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (src[i + 1] === '"') { cell += '"'; i++ } else quoted = false
    } else if (c === '"' && cell.trim() === '') { cell = ''; quoted = true }
    else if (c === sep) endCell()
    else if (c === '\n') endRow()
    else cell += c
  }
  if (cell || row.length) endRow()
  return rows
}

/** '5/4/2026' is read the Indian way, as 5 April. */
export function parseDate(raw: string): string | null {
  const dmy = raw.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
  const iso = dmy ? `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}` : raw
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const d = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : null
}

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export function readStudents(text: string, batches: Batch[], subjects: string[]): { rows: ImportRow[]; problem: string | null } {
  const table = parseTable(text)
  const header = (table[0] ?? []).map(key)
  const col = Object.fromEntries(TEMPLATE.trim().split(',').map((h) => [h, header.indexOf(key(h))]))
  const missing = ['Student name', 'Batch', 'Parent phone'].filter((h) => col[h] < 0)
  if (missing.length) return { rows: [], problem: `The first row must have these column names: ${missing.join(', ')}.` }

  const rows: ImportRow[] = []
  table.forEach((cells, i) => {
    if (i === 0 || cells.every((c) => !c)) return
    const get = (h: string) => (col[h] < 0 ? '' : cells[col[h]] ?? '')
    const errors: string[] = []
    const name = get('Student name')
    if (!name) errors.push('no student name')
    const wanted = key(get('Batch'))
    const batch = batches.find((b) => key(b.name) === wanted)
      ?? (/^(class)?\d+(th)?$/.test(wanted)
        ? only(batches.filter((b) => b.class_level === Number(wanted.replace(/\D/g, '')))) : undefined)
    if (!batch) errors.push(`no batch called "${get('Batch')}"`)

    const guardians: { name: string; phone: string }[] = []
    for (const [n, p, required] of [['Parent name', 'Parent phone', true], ['Second parent name', 'Second parent phone', false]] as const) {
      const raw = get(p)
      if (!raw && !required) continue
      const phone = normalizePhone(raw)
      if (!phone) errors.push(raw ? `"${raw}" is not a mobile number` : 'no parent phone')
      else if (!guardians.some((g) => g.phone === phone)) guardians.push({ name: get(n), phone })
    }

    const feeText = get('Monthly fee').replace(/[₹,\s]/g, '')
    if (feeText && !/^\d+$/.test(feeText)) errors.push(`"${get('Monthly fee')}" is not an amount`)
    const joined = get('Joined on') ? parseDate(get('Joined on')) : undefined
    if (joined === null) errors.push(`"${get('Joined on')}" is not a date like 25/04/2026`)

    rows.push({
      line: i + 1, name, batch: batch?.name ?? get('Batch'),
      error: errors.length ? errors.join('; ') : null,
      student: errors.length ? null : {
        name, batch_id: batch!.id, class_level: batch!.class_level, school: get('School'), subjects,
        monthly_fee: feeText ? Number(feeText) : null, ...(joined && { joined_on: joined }), guardians,
      },
    })
  })
  return { rows, problem: rows.length ? null : 'There are no students below the first row.' }
}

const only = <T,>(list: T[]) => (list.length === 1 ? list[0] : undefined)
