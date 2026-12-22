import { useState } from 'react'
import { Outlet, useOutletContext } from 'react-router'
import { Shell } from '../components/Shell'
import { Load, Sheet, Tabs } from '../components/ui'
import { useStudents, type Student } from '../lib/data'

const nav = [
  { to: '/app', label: 'Home', end: true }, { to: '/app/fees', label: 'Fees' }, { to: '/app/progress', label: 'Progress' },
  { to: '/app/material', label: 'Material' }, { to: '/app/notices', label: 'Notices' },
]

export const useChild = () => useOutletContext<Student>()

export function ParentLayout() {
  const students = useStudents()
  const [chosen, setChosen] = useState(() => localStorage.getItem('child') ?? '')
  return (
    <Shell nav={nav} home="/app">
      <Load query={students}>{(list) => {
        const child = list.find((s) => s.id === chosen) ?? list[0]
        if (!child) return <Sheet><p>No student is linked to this phone number. Please ask Shiksha Classes to add your number.</p></Sheet>
        return (
          <div className="space-y-6">
            {list.length > 1 && <Tabs label="Child" value={child.id} options={list.map((s) => [s.id, s.name.split(' ')[0]])}
              onChange={(id) => { localStorage.setItem('child', id); setChosen(id) }} />}
            {/* The key resets a page's own choices, such as the month, when the child changes. */}
            <Outlet key={child.id} context={child} />
          </div>
        )
      }}</Load>
    </Shell>
  )
}
