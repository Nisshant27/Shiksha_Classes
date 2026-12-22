import { createClient, type PostgrestError } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !key) throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (see .env.example)')

export const db = createClient<Database>(url, key)
export type Tables = Database['public']['Tables']
export type Row<T extends keyof Tables> = Tables[T]['Row']

/** The data of a query, or its error thrown so the page can show it. */
export async function ok<T>(query: PromiseLike<{ data: T; error: PostgrestError | null }>): Promise<NonNullable<T>> {
  const { data, error } = await query
  if (error) throw error
  return data as NonNullable<T>
}

/** Every row, 1,000 at a time, which is the most the database gives in one answer. */
export async function all<T>(
  query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: PostgrestError | null }>,
): Promise<T[]> {
  const rows: T[] = []
  for (;;) {
    const page = await ok(query(rows.length, rows.length + 999))
    rows.push(...page)
    if (page.length < 1000) return rows
  }
}

export function errorText(e: unknown): string {
  const { message = '', code = '' } = (e ?? {}) as { message?: string; code?: string }
  if (/failed to fetch|networkerror|load failed/i.test(message)) return 'No internet connection. Check it and try again.'
  if (code === '23503') return 'This is used by other records, so it cannot be deleted.'
  if (code === '23505') return 'That already exists.'
  if (code === '42501') return 'You do not have permission to do this.'
  return message || 'Something went wrong. Please try again.'
}
