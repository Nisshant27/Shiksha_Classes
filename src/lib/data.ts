import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { all, db, ok, type Row } from './supabase'

export type Guardian = Pick<Row<'guardians'>, 'name' | 'phone' | 'position'>
export type Student = Row<'students'> & { batches: Pick<Row<'batches'>, 'name' | 'monthly_fee'>; guardians: Guardian[] }
export type Fee = {
  id: string; student_id: string; month: string; amount: number; due_date: string
  paid: number; balance: number; status: 'paid' | 'partial' | 'pending' | 'overdue'
}
export type Payment = Row<'payments'>
export type Material = Row<'materials'>
export type Notice = Row<'notices'>
export type Test = Row<'tests'>
export type Batch = Row<'batches'> & { batch_sessions: Row<'batch_sessions'>[] }
export type Mark = Row<'marks'> & { tests: Test }

/** Saves something, then refreshes what is on screen. */
export function useSave<A, R>(save: (args: A) => Promise<R>, done?: (result: R) => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: async (result) => {
      await client.invalidateQueries()
      done?.(result)
    },
  })
}

export const useSettings = () => useQuery({
  queryKey: ['settings'],
  queryFn: () => ok(db.from('settings').select('*').single()),
})

export const useBatches = () => useQuery({
  queryKey: ['batches'],
  queryFn: () => ok(db.from('batches').select('*, batch_sessions(*)').order('class_level').order('name')) as Promise<Batch[]>,
})

export const useStudents = () => useQuery({
  queryKey: ['students'],
  queryFn: () => all((a, b) => db.from('students')
    .select('*, batches(name, monthly_fee), guardians(name, phone, position)')
    .order('name').order('id').order('position', { referencedTable: 'guardians' }).range(a, b)) as unknown as Promise<Student[]>,
})

export const useFees = (filter: { student?: string; month?: string; unpaid?: boolean }) => useQuery({
  queryKey: ['fees', filter],
  queryFn: () => all((a, b) => {
    let q = db.from('fee_status').select('*')
    if (filter.student) q = q.eq('student_id', filter.student)
    if (filter.month) q = q.eq('month', filter.month)
    if (filter.unpaid) q = q.gt('balance', 0)
    return q.order('month', { ascending: false }).order('id').range(a, b)
  }) as Promise<Fee[]>,
})

export const usePayments = (dueIds: string[]) => useQuery({
  queryKey: ['payments', dueIds],
  enabled: dueIds.length > 0,
  queryFn: () => ok(db.from('payments').select('*').in('due_id', dueIds).order('receipt_no', { ascending: false })),
})

export const useMarks = (studentId: string) => useQuery({
  queryKey: ['marks', studentId],
  queryFn: async () => {
    const marks = await ok(db.from('marks').select('*, tests(*)').eq('student_id', studentId)) as unknown as Mark[]
    return marks.sort((a, b) => a.tests.held_on.localeCompare(b.tests.held_on))
  },
})

export const useAttendance = (studentId: string) => useQuery({
  queryKey: ['attendance', studentId],
  queryFn: () => all((a, b) => db.from('attendance').select('date, present')
    .eq('student_id', studentId).order('date', { ascending: false }).range(a, b)),
})

export const useNotices = () => useQuery({
  queryKey: ['notices'],
  queryFn: () => all((a, b) => db.from('notices').select('*').order('created_at', { ascending: false }).order('id').range(a, b)),
})

export const useTests = () => useQuery({
  queryKey: ['tests'],
  queryFn: () => all((a, b) => db.from('tests').select('*').order('held_on', { ascending: false }).order('id').range(a, b)),
})

export const useMaterials = () => useQuery({
  queryKey: ['materials'],
  staleTime: 5 * 60_000,
  refetchInterval: 50 * 60_000, // the file links below stop working after an hour
  queryFn: async () => {
    const rows = await all((a, b) => db.from('materials').select('*').order('created_at', { ascending: false }).order('id').range(a, b))
    const paths = rows.flatMap((m) => m.file_path ?? [])
    const links = new Map<string, string>()
    for (let i = 0; i < paths.length; i += 500) {
      const { data, error } = await db.storage.from('materials').createSignedUrls(paths.slice(i, i + 500), 3600)
      if (error) throw error
      for (const l of data) if (l.path && l.signedUrl) links.set(l.path, l.signedUrl)
    }
    return rows.map((m) => ({ ...m, href: m.file_path ? links.get(m.file_path) ?? null : m.link_url }))
  },
})
export type MaterialWithLink = NonNullable<ReturnType<typeof useMaterials>['data']>[number]
