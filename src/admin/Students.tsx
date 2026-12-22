import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Empty, LinkButton, List, Load, Page, Tag } from '../components/ui'
import { useStudents } from '../lib/data'
import { formatPhone } from '../lib/format'
import { BatchSelect } from './shared'

export function Students() {
  const students = useStudents()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [left, setLeft] = useState(false)
  const batch = params.get('batch') ?? ''
  return (
    <Page title="Students" actions={<><LinkButton to="/admin/students/new">Add student</LinkButton><LinkButton kind="plain" to="/admin/students/import">Import from Excel</LinkButton></>}>
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" aria-label="Search" placeholder="Name or phone number" className="field w-full sm:w-72" value={search} onChange={(e) => setSearch(e.target.value)} />
        <BatchSelect value={batch} all="All batches" onChange={(b) => setParams(b ? { batch: b } : {}, { replace: true })} />
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-pen" checked={left} onChange={(e) => setLeft(e.target.checked)} />Students who left</label>
      </div>
      <Load query={students}>{(all) => {
        const q = search.trim().toLowerCase(), digits = q.replace(/\D/g, '')
        const list = all.filter((s) => s.active !== left && (!batch || s.batch_id === batch)
          && (!q || s.name.toLowerCase().includes(q) || (digits.length > 2 && s.guardians.some((g) => g.phone.includes(digits)))))
        return <>
          <p className="text-soft" aria-live="polite">{list.length} {list.length === 1 ? 'student' : 'students'}</p>
          {list.length === 0 ? <Empty>{all.length === 0 ? 'No students yet. Add them one by one, or all together from Excel.' : 'Nobody matches this search.'}</Empty> : (
            <List>{list.map((s) => (
              <li key={s.id}><Link to={`/admin/students/${s.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 px-4 py-2 hover:text-pen">
                <span><b className="font-semibold">{s.name}</b><span className="block text-base text-soft">{s.guardians[0] ? `${s.guardians[0].name || 'Parent'}, ${formatPhone(s.guardians[0].phone)}` : 'No parent added'}</span></span>
                <Tag tone="info">{s.batches.name}</Tag>
              </Link></li>
            ))}</List>
          )}
        </>
      }}</Load>
    </Page>
  )
}
