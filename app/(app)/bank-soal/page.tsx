'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAllObjectives, useAssignments, useGas, useGasMutation, useInvalidate, useMe, useSubjects, useToast } from '@/lib/hooks';
import { rowCache } from '@/lib/credStore';
import { QTYPE } from '@/lib/consts';
import { kindOf } from '@/lib/nav';
import { roman } from '@/lib/format';
import { Async, Badge, Btn, Card, Confirm, delText, IconBtn, PageHead, Pager, Select, TableWrap, inputCls, tdCls, thCls } from '@/components/ui';
import type { Paged, Rec } from '@/lib/types';

const DIFF: Record<string, ['green' | 'amber' | 'red', string]> = { mudah: ['green', 'Mudah'], sedang: ['amber', 'Sedang'], sukar: ['red', 'Sukar'] };

export default function BankSoal() {
  const me = useMe(); const k = kindOf(me); const router = useRouter(); const toast = useToast(); const inv = useInvalidate();
  const writer = k === 'guru' || k === 'wk';
  const subjects = useSubjects(); const as = useAssignments(writer ? { teacherId: me.profile.id } : {}); const objs = useAllObjectives(as.data?.items);
  const [q, setQ] = useState(''); const [subjectId, setSubjectId] = useState(''); const [grade, setGrade] = useState(''); const [obj, setObj] = useState(''); const [type, setType] = useState(''); const [diff, setDiff] = useState(''); const [page, setPage] = useState(1);
  const list = useGas<Paged<Rec>>('question.list', { scope: 'shared', q: q || undefined, subjectId: subjectId || undefined, gradeLevel: grade ? Number(grade) : undefined, objectiveId: obj || undefined, type: type || undefined, page, pageSize: 5 });
  const [del, setDel] = useState<Rec | null>(null); const rm = useGasMutation('question.delete');
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const rows = (list.data?.items ?? []).filter((r) => !diff || r.difficulty === diff); // filter kesulitan di klien (tidak ada di kontrak)
  return (
    <>
      <PageHead title="Bank Soal" sub="Kelola kumpulan soal, tingkat kesulitan, dan tujuan pembelajaran untuk asesmen." right={writer && <Btn onClick={() => router.push('/bank-soal/baru')}><Plus className="w-4 h-4" />Tambah Soal</Btn>} />
      <Card>
        <div className="flex flex-wrap gap-2 mb-4">
          <div className="relative flex-1 min-w-[200px]"><Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" aria-hidden /><input className={inputCls + ' pl-10'} placeholder="Cari soal..." aria-label="Cari soal" value={q} onChange={(e) => reset(setQ)(e.target.value)} /></div>
          <Select className="w-auto" aria-label="Mapel" value={subjectId} onChange={reset(setSubjectId)}><option value="">Mapel</option>{(subjects.data?.items ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
          <Select className="w-auto" aria-label="Tingkat" value={grade} onChange={reset(setGrade)}><option value="">Tingkat</option>{[7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g}>Kelas {roman(g)}</option>)}</Select>
          <Select className="w-auto" aria-label="TP" value={obj} onChange={reset(setObj)}><option value="">TP</option>{(objs.data ?? []).map((o) => <option key={o.id} value={o.id}>{o.code}{o.className ? ` (${o.className})` : ''}</option>)}</Select>
          <Select className="w-auto" aria-label="Tipe" value={type} onChange={reset(setType)}><option value="">Tipe</option>{Object.entries(QTYPE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          <Select className="w-auto" aria-label="Kesulitan" value={diff} onChange={setDiff}><option value="">Kesulitan</option>{Object.entries(DIFF).map(([v, [, l]]) => <option key={v} value={v}>{l}</option>)}</Select>
        </div>
        <Async q={list} isEmpty={(d) => d.items.length === 0} empty="Belum ada soal. Tambahkan soal pertama Anda.">{(d) => <>
          <TableWrap><thead><tr className="bg-surface-container-low">{['Soal', 'Tipe', 'TP', 'Kesulitan', 'Level Kognitif', 'Bobot', 'Dibagikan', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((r) => { const mine = r.ownerId === me.profile.id;
              return (<tr key={r.id} className="border-t border-surface-container">
                <td className={tdCls + ' max-w-[320px]'}><p className="line-clamp-2">{r.stem}</p></td><td className={tdCls}>{QTYPE[r.type] ?? r.type}</td><td className={tdCls}>{r.objectiveCode ?? '–'}</td>
                <td className={tdCls}><Badge tone={DIFF[r.difficulty]?.[0] ?? 'gray'}>{DIFF[r.difficulty]?.[1] ?? r.difficulty}</Badge></td><td className={tdCls}>{r.cognitiveLevel}</td><td className={tdCls}>{r.scoreWeight}</td>
                <td className={tdCls}>{mine ? (r.isShared ? 'Ya' : '—') : `Dibagikan oleh ${r.ownerName}`}</td>
                <td className={tdCls}>{mine && writer && <div className="flex gap-1"><IconBtn label="Ubah" onClick={() => { rowCache.set(`q:${r.id}`, r); router.push(`/bank-soal/${r.id}`); }}><Pencil className="w-4 h-4" /></IconBtn><IconBtn label="Hapus" onClick={() => setDel(r)}><Trash2 className="w-4 h-4" /></IconBtn></div>}</td></tr>); })}</tbody></TableWrap>
          <Pager page={page} pageSize={5} total={d.total} onPage={setPage} unit="soal" /></>}</Async>
      </Card>
      {del && <Confirm title="Hapus soal" text={delText('soal ini')} busy={rm.isPending} onClose={() => setDel(null)} onConfirm={async () => { try { await rm.mutateAsync({ id: del.id }); inv('question.list'); setDel(null); toast('Soal dihapus.'); } catch (e) { toast((e as Error).message, 'err'); setDel(null); } }} />}
    </>
  );
}
