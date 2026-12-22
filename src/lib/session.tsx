import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { db, ok } from './supabase'

const Context = createContext<Session | null | undefined>(undefined)

/** undefined while we find out, null when nobody is logged in. */
export const useSession = () => useContext(Context)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>()
  const client = useQueryClient()
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((event, s) => {
      // The next person to use this phone must not see the last one's data.
      if (event === 'SIGNED_OUT') client.clear()
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [client])
  return <Context value={session}>{children}</Context>
}

/** Only decides which screens to show. The database decides what data they get. */
export function useIsAdmin() {
  const user = useSession()?.user.id
  return useQuery({ queryKey: ['am_i_admin', user], enabled: !!user, staleTime: 5 * 60_000, queryFn: async () => (await ok(db.rpc('am_i_admin'))) ?? false })
}
