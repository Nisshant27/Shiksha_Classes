// Turns a backup downloaded from "Settings and backup" into SQL for an EMPTY
// database that already has the migrations:
//
//   node scripts/restore.mjs shiksha-backup-2026-12-22.json > restore.sql
//   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f restore.sql
//
// It runs as one transaction and stops at the first clash, so it never mixes
// a backup into existing records. `admins` and uploaded files are not in it.
import { readFileSync } from 'node:fs'

const [file] = process.argv.slice(2)
if (!file) {
  console.error('Usage: node scripts/restore.mjs <backup.json> > restore.sql')
  process.exit(1)
}
const { tables } = JSON.parse(readFileSync(file, 'utf8'))
const out = ['begin;', 'delete from public.settings;']
for (const [table, rows] of Object.entries(tables)) {
  if (!/^[a-z_]+$/.test(table)) throw new Error(`Unexpected table name: ${table}`)
  if (rows.length === 0) continue
  const json = JSON.stringify(rows).replaceAll("'", "''")
  out.push(`insert into public.${table} overriding system value select * from json_populate_recordset(null::public.${table}, '${json}');`)
}
out.push("select setval(pg_get_serial_sequence('public.payments', 'receipt_no'), coalesce(max(receipt_no), 0) + 1, false) from public.payments;")
out.push('commit;')
console.log(out.join('\n'))
