import { useState } from 'react'
import { MaterialItem } from '../components/MaterialItem'
import { Button, Dialog, Empty, Field, Form, LinkButton, List, Load, Page, Problem, Tabs, text } from '../components/ui'
import { useBatches, useMaterials, useSave, useSettings, type Material } from '../lib/data'
import { CLASS_LEVELS, formatSize } from '../lib/format'
import { db, ok } from '../lib/supabase'
import { batchOptions, BatchSelect, confirmed } from './shared'

type Kind = 'homework' | 'notes' | 'library'
const MAX = 50 * 1024 * 1024
const TYPES = '.pdf,.jpg,.jpeg,.png,.webp,.txt,.doc,.docx,.ppt,.pptx,.xls,.xlsx'

export function Materials() {
  const materials = useMaterials(), batches = useBatches()
  const [kind, setKind] = useState<Kind>('homework'), [batch, setBatch] = useState(''), [adding, setAdding] = useState(false)
  const remove = useSave(async (m: Material) => {
    await ok(db.from('materials').delete().eq('id', m.id).select())
    if (m.file_path) { const { error } = await db.storage.from('materials').remove([m.file_path]); if (error) throw error }
  })
  const used = materials.data?.reduce((n, m) => n + (m.file_size ?? 0), 0) ?? 0
  return (
    <Page title="Homework, notes, library" actions={<Button onClick={() => setAdding(true)}>{kind === 'homework' ? 'Add homework' : kind === 'notes' ? 'Add notes' : 'Add to library'}</Button>}>
      <Tabs<Kind> label="Kind" value={kind} onChange={setKind} options={[['homework', 'Homework'], ['notes', 'Notes'], ['library', 'Library']]} />
      {kind !== 'library' && <BatchSelect value={batch} all="All batches" onChange={setBatch} />}
      <Problem error={remove.error} />
      <Load query={materials}>{(all) => {
        const list = all.filter((m) => m.kind === kind && (kind === 'library' || !batch || m.batch_id === batch))
        return list.length === 0 ? <Empty>Nothing here yet.</Empty> : <List>{list.map((m) => (
          <MaterialItem key={m.id} item={m} where={m.kind === 'library' ? (m.class_level ? `Class ${m.class_level}` : 'All classes') : batches.data?.find((b) => b.id === m.batch_id)?.name}
            actions={<><LinkButton kind="quiet" to={`/admin/messages?about=material&id=${m.id}`}>Tell parents</LinkButton>
              <Button kind="danger" disabled={remove.isPending} onClick={() => confirmed(`Delete "${m.title}"? Parents will no longer see it.`) && remove.mutate(m)}>Delete</Button></>} />
        ))}</List>
      }}</Load>
      <p className="text-base text-soft">Files use {formatSize(used)} of the 1 GB that comes free. Links use no space.</p>
      {adding && <MaterialDialog kind={kind} batch={batch} onClose={() => setAdding(false)} />}
    </Page>
  )
}

function MaterialDialog({ kind, batch, onClose }: { kind: Kind; batch: string; onClose: () => void }) {
  const batches = useBatches().data, subjects = useSettings().data?.subjects ?? []
  const save = useSave(async (f: FormData) => {
    const file = f.get('file') as File, link = text(f, 'link_url')
    const hasFile = file.size > 0
    if (hasFile && link) throw new Error('Add a file or a link, not both.')
    if (!hasFile && !link && kind !== 'homework') throw new Error('Choose a file or add a link.')
    if (link && !/^https?:\/\//i.test(link)) throw new Error('The link must start with https://')
    if (file.size > MAX) throw new Error(`This file is ${formatSize(file.size)}. The largest allowed is 50 MB. A smaller PDF, or a link, will work.`)
    const path = hasFile ? `${crypto.randomUUID()}.${file.name.split('.').pop()!.toLowerCase().replace(/[^a-z0-9]/g, '')}` : null
    if (path) {
      const { error } = await db.storage.from('materials').upload(path, file)
      if (error) throw /mime/i.test(error.message) ? new Error('This kind of file cannot be added. Use a PDF, photo, Word, PowerPoint or Excel file.') : error
    }
    const { error } = await db.from('materials').insert({
      kind, title: text(f, 'title'), description: text(f, 'description'), subject: text(f, 'subject'),
      batch_id: kind === 'library' ? null : text(f, 'batch_id'), class_level: kind === 'library' && text(f, 'class_level') ? Number(f.get('class_level')) : null,
      due_on: text(f, 'due_on') || null, link_url: link || null, file_path: path, file_name: path ? file.name : null, file_size: path ? file.size : null,
    })
    if (error) {
      if (path) await db.storage.from('materials').remove([path]) // do not leave a file nobody can see
      throw error
    }
  }, onClose)
  return (
    <Dialog title={kind === 'homework' ? 'Add homework' : kind === 'notes' ? 'Add notes' : 'Add to library'} onClose={onClose}>
      <Form save={save} label="Add" onSave={(f) => save.mutate(f)}>
        <Field label="Title"><input name="title" required maxLength={200} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {kind === 'library'
            ? <Field label="Class"><select name="class_level"><option value="">All classes</option>{CLASS_LEVELS.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></Field>
            : <Field label="Batch"><select name="batch_id" required defaultValue={batch || undefined}>{batchOptions(batches)}</select></Field>}
          <Field label="Subject"><select name="subject"><option value="">All subjects</option>{subjects.map((s) => <option key={s}>{s}</option>)}</select></Field>
          {kind === 'homework' && <Field label="To be done by (optional)"><input name="due_on" type="date" /></Field>}
        </div>
        <Field label="Details (optional)"><textarea name="description" maxLength={2000} /></Field>
        <Field label="File" hint="PDF, photo, Word, PowerPoint or Excel, up to 50 MB"><input name="file" type="file" accept={TYPES} /></Field>
        <Field label="Or a link" hint={kind === 'library' ? 'Upload only what you are allowed to share, such as your own notes. For other books, link to the official copy.' : undefined}><input name="link_url" type="url" placeholder="https://" /></Field>
      </Form>
    </Dialog>
  )
}
