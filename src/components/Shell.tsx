import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { db } from '../lib/supabase'
import { Button } from './ui'

export type NavItem = { to: string; label: string; end?: boolean }

/** Links down the side on a computer, along the bottom on a phone. `more` links are only down the side. */
export function Shell({ nav, more = [], home, children }: { nav: NavItem[]; more?: NavItem[]; home: string; children: ReactNode }) {
  const side = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-11 items-center rounded-md px-3 ${isActive ? 'bg-wash font-semibold text-pen-dark' : 'hover:bg-paper'}`
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_1fr]">
      <aside className="border-b border-rule bg-sheet lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-2 px-4 py-2 lg:sticky lg:top-0 lg:block lg:py-5">
          <NavLink to={home} className="font-display text-xl font-semibold text-pen">Shiksha Classes</NavLink>
          <nav aria-label="Main" className="mt-4 hidden space-y-0.5 lg:block">
            {[...nav.filter((n) => !n.to.endsWith('/more')), ...more].map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={side}>{n.label}</NavLink>)}
          </nav>
          <Button kind="quiet" className="lg:mt-4" onClick={() => db.auth.signOut({ scope: 'local' })}>Log out</Button>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-5xl min-w-0 px-4 pt-6 pb-28 lg:px-8 lg:pb-12">{children}</main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 flex border-t border-rule bg-sheet pb-[env(safe-area-inset-bottom)] lg:hidden">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => `flex min-h-14 flex-1 items-center justify-center border-t-3 px-0.5 text-center text-base leading-tight ${isActive ? 'border-pen font-semibold text-pen-dark' : 'border-transparent text-soft'}`}>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
