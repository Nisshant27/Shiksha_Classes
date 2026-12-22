import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router'
import { Load } from './components/ui'
import { useIsAdmin, useSession } from './lib/session'
import { Login } from './Login'
import { ParentLayout } from './parent/Layout'
import { ParentFees, ParentHome, ParentMaterial, ParentNotices, ParentProgress } from './parent/pages'
import { PublicPage } from './PublicPage'
import { Receipt } from './Receipt'

// Parents never need mom's screens, so their phones only download them for her.
const AdminRoutes = lazy(() => import('./admin/routes'))
const wait = <p role="status" className="p-6 text-soft">Loading…</p>

/** Sends each person to their own screens: mom to /admin, parents to /app. */
function Only({ admin }: { admin?: boolean }) {
  const session = useSession()
  const isAdmin = useIsAdmin()
  if (session === undefined) return wait
  if (session === null) return <Navigate to="/login" replace />
  if (admin === undefined) return <Outlet />
  return <Load query={isAdmin}>{(yes) => yes === admin ? <Outlet /> : <Navigate to={yes ? '/admin' : '/app'} replace />}</Load>
}

export const App = () => (
  <Suspense fallback={wait}>
    <Routes>
      <Route index element={<PublicPage />} />
      <Route path="login" element={<Login />} />
      <Route element={<Only />}><Route path="receipt/:id" element={<Receipt />} /></Route>
      <Route element={<Only admin={false} />}>
        <Route path="app" element={<ParentLayout />}>
          <Route index element={<ParentHome />} />
          <Route path="fees" element={<ParentFees />} />
          <Route path="progress" element={<ParentProgress />} />
          <Route path="material" element={<ParentMaterial />} />
          <Route path="notices" element={<ParentNotices />} />
        </Route>
      </Route>
      <Route element={<Only admin />}><Route path="admin/*" element={<AdminRoutes />} /></Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
)
