import { Link, Route, Routes } from 'react-router'
import { Shell } from '../components/Shell'
import { Empty, List, Page } from '../components/ui'
import { Attendance } from './Attendance'
import { Batches } from './Batches'
import { Dashboard } from './Dashboard'
import { Enquiries } from './Enquiries'
import { Fees } from './Fees'
import { ImportStudents } from './ImportStudents'
import { Materials } from './Materials'
import { Messages } from './Messages'
import { Notices } from './Notices'
import { Settings } from './Settings'
import { StudentForm } from './StudentForm'
import { StudentPage } from './StudentPage'
import { Students } from './Students'
import { TestMarks, Tests } from './Tests'

const nav = [
  { to: '/admin', label: 'Home', end: true }, { to: '/admin/attendance', label: 'Attendance' }, { to: '/admin/fees', label: 'Fees' },
  { to: '/admin/students', label: 'Students' }, { to: '/admin/more', label: 'More' },
]
const more = [
  { to: '/admin/messages', label: 'WhatsApp messages' }, { to: '/admin/tests', label: 'Tests and marks' },
  { to: '/admin/materials', label: 'Homework, notes, library' }, { to: '/admin/notices', label: 'Notices and calendar' },
  { to: '/admin/enquiries', label: 'Enquiries' }, { to: '/admin/batches', label: 'Batches and timings' }, { to: '/admin/settings', label: 'Settings and backup' },
]

export default function AdminRoutes() {
  return (
    <Shell nav={nav} more={more} home="/admin">
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="fees" element={<Fees />} />
        <Route path="students" element={<Students />} />
        <Route path="students/new" element={<StudentForm />} />
        <Route path="students/import" element={<ImportStudents />} />
        <Route path="students/:id" element={<StudentPage />} />
        <Route path="students/:id/edit" element={<StudentForm />} />
        <Route path="messages" element={<Messages />} />
        <Route path="tests" element={<Tests />} />
        <Route path="tests/:id" element={<TestMarks />} />
        <Route path="materials" element={<Materials />} />
        <Route path="notices" element={<Notices />} />
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="batches" element={<Batches />} />
        <Route path="settings" element={<Settings />} />
        <Route path="more" element={<Page title="More"><List>{more.map((m) => (
          <li key={m.to}><Link to={m.to} className="flex min-h-14 items-center justify-between px-4 font-semibold">{m.label}<span aria-hidden className="text-soft">›</span></Link></li>
        ))}</List></Page>} />
        <Route path="*" element={<Empty>This page does not exist.</Empty>} />
      </Routes>
    </Shell>
  )
}
