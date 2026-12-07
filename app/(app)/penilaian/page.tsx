'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2 } from 'lucide-react';
import { assignmentLabel, useAssignments, useGas, useGasMutation, useInvalidate, useMe, useToast, useYears } from '@/lib/hooks';
import { fmtDate, termLabel, todayYmd } from '@/lib/format';
import { Async, Badge, Btn, Card, CardHead, Confirm, Field, IconBtn, Modal, Notice, PageHead, Select, TableWrap, inputCls, tdCls, thCls } from '@/components/ui';
import type { Objective, Rec } from '@/lib/types';

const CATS: [string, string][] = [['formatif', 'Formatif'], ['sumatif', 'Sumatif'], ['sts', 'STS'], ['sas', 'SAS'], ['praktik', 'Praktik'], ['tugas', 'Tugas']];
const catLabel = (v: string) => CATS.find((c) => c[0] === v)?.[1] ?? v;

function Create({ onClose, assignments }: { onClose: () => void; assignments: { id: string; label: string }[] }) {
  const me = useMe(); const toast = useToast(); const inv = useInvalidate();
  const [f, setF] = useState({ title: '', category: 'formatif', assignmentId: assignments[0]?.id ?? '', date: todayYmd(), maxScore: 100 });
  const [items, setItems] = useState<{ max: number; obj: string }[]>([]); const [err, setErr] = useState<string | null>(null);
  const objs = useGas<{ items: Objective[] }>('objective.list', { assignmentId: f.assignmentId }, { enabled: !!f.assignmentId });
  const save = useGasMutation('assessment.save');
  const sum = items.reduce((s, i) => s + (Number(i.max) || 0), 0);
  const submit = async () => {
    setErr(null);
    if (!f.title.trim()) return setErr('Judul asesmen wajib diisi.');
    if (!f.assignmentId) return setErr('Pilih kelas dan mapel.');
    if (!(Number(f.maxScore) > 0)) return setErr('Skor maksimum harus lebih dari 0.');
    try {
      await save.mutateAsync({ assignmentId: f.assignmentId, semesterId: me.activeSemester?.id, title: f.title.trim(), category: f.category, date: f.date, maxScore: Number(f.maxScore), analyzeItems: items.length > 0, items: items.map((i, n) => ({ itemNo: n + 1, objectiveId: i.obj || undefined, maxScore: Number(i.max) })) });
      inv('assessment.list'); toast('Asesmen disimpan.'); onClose();
    } catch (e) { setErr((e as Error).message); }
  };
  return (
    <Modal wide title="Buat Asesmen" onClose={onClose} footer={<><Btn variant="soft" onClick={onClose}>Batal</Btn><Btn loading={save.isPending} onClick={submit}>Simpan</Btn></>}>
      {err && <Notice tone="red">{err}</Notice>}
      <Field label="Judul asesmen" htmlFor="j"><input id="j" className={inputCls} maxLength={200} placeholder="Contoh: Ulangan Harian Bab 2 - Zat dan Perubahannya" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Kategori"><Select value={f.category} onChange={(v) => setF({ ...f, category: v })}>{CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Kelas · Mapel"><Select value={f.assignmentId} onChange={(v) => { setF({ ...f, assignmentId: v }); setItems((it) => it.map((x) => ({ ...x, obj: '' }))); }}>{assignments.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</Select></Field>
        <Field label="Tanggal"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Skor Maksimum"><input type="number" min={1} className={inputCls} value={f.maxScore} onChange={(e) => setF({ ...f, maxScore: Number(e.target.value) })} /></Field>
      </div>
      <div><div className="flex items-center justify-between mb-2"><h3 className="text-label-lg">Butir Soal (opsional)</h3><span className="text-body-sm text-on-surface-variant">Total bobot: {sum}</span></div>
        {items.length > 0 && <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}>No</th><th className={thCls}>Skor Maks Butir</th><th className={thCls}>TP (opsional)</th><th className={thCls}><span className="sr-only">Aksi</span></th></tr></thead>
          <tbody>{items.map((it, i) => (<tr key={i} className="border-t border-surface-container"><td className={tdCls}>{i + 1}</td>
            <td className={tdCls}><input type="number" min={0} aria-label={`Skor maks butir ${i + 1}`} className={inputCls + ' h-9 w-24'} value={it.max} onChange={(e) => setItems((l) => l.map((x, j) => (j === i ? { ...x, max: Number(e.target.value) } : x)))} /></td>
            <td className={tdCls}><Select aria-label={`TP butir ${i + 1}`} className="h-9" value={it.obj} onChange={(v) => setItems((l) => l.map((x, j) => (j === i ? { ...x, obj: v } : x)))}><option value="">—</option>{(objs.data?.items ?? []).map((o) => <option key={o.id} value={o.id}>{o.code}</option>)}</Select></td>
            <td className={tdCls}><IconBtn label="Hapus butir" onClick={() => setItems((l) => l.filter((_, j) => j !== i))}><Trash2 className="w-4 h-4" /></IconBtn></td></tr>))}</tbody></TableWrap>}
        <Btn small variant="soft" className="mt-2" onClick={() => setItems((l) => [...l, { max: 0, obj: '' }])}>+ Tambah Butir</Btn>
        {items.length > 0 && sum !== Number(f.maxScore) && <div className="mt-2"><Notice tone="amber">Total skor butir ({sum}) tidak sama dengan skor maksimum ({f.maxScore}).</Notice></div>}</div>
    </Modal>
  );
}

export default function Penilaian() {
  const me = useMe(); const toast = useToast(); const inv = useInvalidate();
  const as = useAssignments({ teacherId: me.profile.id }); const years = useYears();
  const [aid, setAid] = useState(''); const [cat, setCat] = useState(''); const [sem, setSem] = useState(me.activeSemester?.id ?? ''); const [q, setQ] = useState('');
  const [open, setOpen] = useState(false); const [del, setDel] = useState<Rec | null>(null);
  const list = useGas<{ items: Rec[] }>('assessment.list', { assignmentId: aid || undefined, semesterId: sem || undefined });
  const rm = useGasMutation('assessment.delete');
  const sems = (years.data?.items ?? []).flatMap((y) => (y.semesters ?? []).map((s) => ({ id: s.id, label: `${termLabel(s.term)} ${y.name}` })));
  const opts = (as.data?.items ?? []).map((a) => ({ id: a.id, label: assignmentLabel(a) }));
  const rows = (list.data?.items ?? []).filter((r) => (!cat || r.category === cat) && (!q || r.title.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <PageHead title="Penilaian" sub="Kelola daftar asesmen, pantau progres input nilai, dan perbarui hasil belajar siswa." right={<Btn onClick={() => setOpen(true)} disabled={opts.length === 0}><Plus className="w-4 h-4" />Buat Asesmen</Btn>} />
      {as.data && opts.length === 0 && <div className="mb-4"><Notice tone="amber">Anda belum memiliki penugasan mengajar. Hubungi admin sekolah.</Notice></div>}
      <Card className="mb-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Field label="Kelas dan Mata Pelajaran"><Select value={aid} onChange={setAid}><option value="">Semua Kelas</option>{opts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</Select></Field>
        <Field label="Kategori Asesmen"><Select value={cat} onChange={setCat}><option value="">Semua Kategori</option>{CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Semester"><Select value={sem} onChange={setSem}>{sems.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select></Field>
        <Field label="Cari"><input className={inputCls} placeholder="Cari judul asesmen..." value={q} onChange={(e) => setQ(e.target.value)} /></Field>
      </Card>
      <Card><CardHead title="Daftar Asesmen" right={<Badge tone="green">{rows.length} Asesmen Aktif</Badge>} />
        <Async q={list} isEmpty={(d) => d.items.length === 0} empty="Belum ada asesmen untuk semester ini.">{() => (
          <TableWrap><thead><tr className="bg-surface-container-low">{['Judul', 'Kategori', 'Kelas', 'Tanggal', 'Skor Maks', 'Terisi', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((r) => (<tr key={r.id} className="border-t border-surface-container">
              <td className={tdCls + ' font-medium'}>{r.title}</td><td className={tdCls}><Badge>{catLabel(r.category)}</Badge></td><td className={tdCls}>{r.className}</td><td className={tdCls + ' whitespace-nowrap'}>{fmtDate(r.date)}</td><td className={tdCls}>{r.maxScore}</td><td className={tdCls}>{r.filled ?? 0}/{r.total ?? 0}</td>
              <td className={tdCls}><div className="flex items-center gap-1"><Link href={`/penilaian/${r.id}/nilai`} className="px-3 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-md font-semibold whitespace-nowrap">{(r.filled ?? 0) === 0 ? 'Input Nilai' : 'Lihat / Edit Nilai'}</Link><IconBtn label="Hapus" onClick={() => setDel(r)}><Trash2 className="w-4 h-4" /></IconBtn></div></td></tr>))}</tbody></TableWrap>)}</Async>
        <p className="text-body-sm text-on-surface-variant mt-3">Menampilkan {rows.length} asesmen</p></Card>
      {open && <Create onClose={() => setOpen(false)} assignments={opts} />}
      {del && <Confirm title="Hapus Asesmen?" text="Apakah Anda yakin ingin menghapus asesmen ini? Tindakan ini tidak dapat dibatalkan." busy={rm.isPending} onClose={() => setDel(null)} onConfirm={async () => { try { await rm.mutateAsync({ id: del.id }); inv('assessment.list'); setDel(null); toast('Asesmen dihapus.'); } catch (e) { toast((e as Error).message, 'err'); setDel(null); } }} />}
    </>
  );
}
