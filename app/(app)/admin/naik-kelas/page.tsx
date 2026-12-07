'use client';
import { useEffect, useState } from 'react';
import { callGas } from '@/lib/gas';
import { useClasses, useGas, useGasMutation, useInvalidate, useMe, useToast, useYears } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { fmtDate, fmtPct } from '@/lib/format';
import { Async, Badge, Btn, Card, Confirm, Field, Modal, Notice, PageHead, Seg, Select, TableWrap, inputCls, tdCls, textareaCls, thCls } from '@/components/ui';
import type { Paged, Rec } from '@/lib/types';

const DEC: [string, string][] = [['naik', 'Naik Kelas'], ['tinggal', 'Tinggal Kelas'], ['lulus', 'Lulus'], ['pindah_keluar', 'Pindah Keluar']];
const KEY = 'siadmin.promotionBatchId'; // hanya ID batch (bukan data sensitif)

function Batch({ canEdit }: { canEdit: boolean }) {
  const me = useMe(); const toast = useToast(); const inv = useInvalidate(); const years = useYears();
  const [batchId, setBatchId] = useState<string | undefined>(undefined);
  useEffect(() => { try { setBatchId(localStorage.getItem(KEY) ?? undefined); } catch { /* abaikan */ } }, []);
  const [cf, setCf] = useState(''); const [search, setSearch] = useState('');
  const q = useGas<Rec>('promotion.batch.get', { batchId, classId: cf || undefined });
  const b = q.data?.batch as Rec | undefined; const toClasses = useClasses(b?.toYearId); const fromClasses = useClasses(b?.fromYearId);
  const [rows, setRows] = useState<Rec[]>([]); const [sel, setSel] = useState<string[]>([]); const [dirty, setDirty] = useState<Set<string>>(new Set());
  useEffect(() => { if (q.data) { setRows((q.data.items ?? []) as Rec[]); setDirty(new Set()); setSel([]); } }, [q.data]);
  const [bulk, setBulk] = useState({ decision: 'naik', toClassId: '' });
  const [create, setCreate] = useState(false); const [yf, setYf] = useState({ from: '', to: '' }); const [commit, setCommit] = useState(false); const [err, setErr] = useState<string | null>(null);
  const draft = b?.status === 'draft'; const editable = canEdit && draft;
  const complete = (r: Rec) => !!r.decision && (!(r.decision === 'naik' || r.decision === 'tinggal') || !!r.toClassId);
  const done = rows.filter(complete).length;
  const upd = (id: string, p: Rec) => { setRows((rs) => rs.map((r) => (r.studentId === id ? { ...r, ...p } : r))); setDirty((d) => new Set(d).add(id)); };
  const save = useGasMutation('promotion.item.save'); const mk = useGasMutation<Rec>('promotion.batch.create'); const cm = useGasMutation<Rec>('promotion.batch.commit');
  const saveAll = async () => { try { await save.mutateAsync({ batchId: b!.id, items: rows.filter((r) => dirty.has(r.studentId) && r.decision).map((r) => ({ studentId: r.studentId, decision: r.decision, toClassId: r.toClassId || undefined, note: r.note || undefined })) }); inv('promotion.batch.get'); toast('Perubahan disimpan.'); } catch (e) { toast((e as Error).message, 'err'); } };
  const shown = rows.filter((r) => !search || String(r.name).toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <Card className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-headline-sm">{b ? `Batch ${b.fromYearName ?? ''} → ${b.toYearName ?? ''}` : 'Belum ada batch'}</h2>{b && <p className="text-body-md text-on-surface-variant">{done} dari {rows.length} siswa sudah lengkap</p>}</div>
        <div className="flex items-center gap-2">{b && <Badge tone={draft ? 'amber' : 'green'}>{draft ? 'Draf' : 'Disahkan'}</Badge>}
          {canEdit && <Btn variant="soft" onClick={() => { setErr(null); setCreate(true); }}>Buat Batch Baru</Btn>}{editable && <Btn onClick={() => setCommit(true)}>Sahkan Batch</Btn>}</div>
        {b && <div className="basis-full h-2 bg-surface-container rounded-full overflow-hidden" aria-hidden><div className="h-full bg-primary-container" style={{ width: `${rows.length ? (done / rows.length) * 100 : 0}%` }} /></div>}</Card>
      <Card>
        <Async q={q} isEmpty={(d) => !d.batch} empty="Belum ada batch naik kelas. Klik “Buat Batch Baru”.">{() => (<>
          <div className="flex flex-wrap gap-2 mb-3"><Select className="w-auto" aria-label="Kelas asal" value={cf} onChange={setCf}><option value="">Kelas Asal</option>{(fromClasses.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
            <input className={inputCls + ' max-w-xs'} placeholder="Cari nama siswa..." aria-label="Cari siswa" value={search} onChange={(e) => setSearch(e.target.value)} />
            {editable && sel.length > 0 && <div className="flex items-center gap-2 bg-primary-fixed rounded-xl px-3"><span className="text-label-md">{sel.length} dipilih</span>
              <Select className="h-9 w-auto" aria-label="Keputusan massal" value={bulk.decision} onChange={(v) => setBulk({ ...bulk, decision: v })}>{DEC.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
              <Select className="h-9 w-auto" aria-label="Kelas tujuan massal" value={bulk.toClassId} onChange={(v) => setBulk({ ...bulk, toClassId: v })}><option value="">Kelas Tujuan</option>{(toClasses.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
              <Btn small onClick={() => sel.forEach((id) => upd(id, { decision: bulk.decision, toClassId: bulk.decision === 'naik' || bulk.decision === 'tinggal' ? bulk.toClassId : '' }))}>Terapkan</Btn></div>}</div>
          <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}><input type="checkbox" aria-label="Pilih semua" disabled={!editable} className="accent-[#166534]" checked={shown.length > 0 && shown.every((r) => sel.includes(r.studentId))} onChange={(e) => setSel(e.target.checked ? shown.map((r) => r.studentId) : [])} /></th>{['Siswa', 'Kelas Asal', 'Rata-rata', 'Kehadiran', 'Keputusan', 'Kelas Tujuan', 'Kelengkapan'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
            <tbody>{shown.map((r) => (<tr key={r.studentId} className="border-t border-surface-container">
              <td className={tdCls}><input type="checkbox" aria-label={`Pilih ${r.name}`} disabled={!editable} className="accent-[#166534]" checked={sel.includes(r.studentId)} onChange={() => setSel((s) => (s.includes(r.studentId) ? s.filter((x) => x !== r.studentId) : [...s, r.studentId]))} /></td>
              <td className={tdCls + ' font-medium'}>{r.name}</td><td className={tdCls}>{fromClasses.data?.items.find((c) => c.id === r.fromClassId)?.name ?? '–'}</td><td className={tdCls}>{r.avgScore ?? '–'}</td><td className={tdCls}>{fmtPct(r.attendancePct)}</td>
              <td className={tdCls}><Select className="h-9" disabled={!editable} aria-label={`Keputusan ${r.name}`} value={r.decision ?? ''} onChange={(v) => upd(r.studentId, { decision: v, toClassId: v === 'naik' || v === 'tinggal' ? r.toClassId : '' })}><option value="">Pilih</option>{DEC.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></td>
              <td className={tdCls}><Select className="h-9" disabled={!editable || !(r.decision === 'naik' || r.decision === 'tinggal')} aria-label={`Kelas tujuan ${r.name}`} value={r.toClassId ?? ''} onChange={(v) => upd(r.studentId, { toClassId: v })}><option value="">—</option>{(toClasses.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></td>
              <td className={tdCls}><Badge tone={complete(r) ? 'green' : 'amber'}>{complete(r) ? 'Lengkap' : 'Belum lengkap'}</Badge></td></tr>))}</tbody></TableWrap>
          {editable && <div className="flex justify-end mt-4"><Btn loading={save.isPending} disabled={dirty.size === 0} onClick={saveAll}>Simpan Perubahan</Btn></div>}</>)}</Async>
      </Card>
      {create && <Modal title="Buat Batch Baru" sub="Draf berisi seluruh siswa aktif." onClose={() => setCreate(false)} footer={<><Btn variant="soft" onClick={() => setCreate(false)}>Batal</Btn><Btn loading={mk.isPending} onClick={async () => { setErr(null); if (!yf.from || !yf.to || yf.from === yf.to) return setErr('Pilih tahun asal dan tahun tujuan yang berbeda.'); try { const r = await mk.mutateAsync({ fromYearId: yf.from, toYearId: yf.to }); try { localStorage.setItem(KEY, r.batch.id); } catch { /* abaikan */ } setBatchId(r.batch.id); inv('promotion.batch.get'); setCreate(false); toast('Batch dibuat.'); } catch (e) { setErr((e as Error).message); } }}>Buat Batch</Btn></>}>
        {err && <Notice tone="red">{err}</Notice>}<Field label="Tahun ajaran asal"><Select value={yf.from} onChange={(v) => setYf({ ...yf, from: v })}><option value="">Pilih</option>{(years.data?.items ?? []).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></Field>
        <Field label="Tahun ajaran tujuan"><Select value={yf.to} onChange={(v) => setYf({ ...yf, to: v })}><option value="">Pilih</option>{(years.data?.items ?? []).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></Field></Modal>}
      {commit && <Confirm title="Sahkan Batch" text="Pengesahan menjalankan kenaikan kelas secara atomik dan tidak dapat dibatalkan. Pastikan seluruh siswa sudah lengkap. Memerlukan verifikasi dua langkah." confirmLabel="Sahkan" busy={cm.isPending} onClose={() => setCommit(false)}
        onConfirm={async () => { try { const r = await cm.mutateAsync({ batchId: b!.id }); inv('promotion.batch.get', 'class.list'); toast(`Disahkan: ${r.promoted} naik, ${r.retained} tinggal, ${r.graduated} lulus, ${r.left} pindah keluar.`); } catch (e) { toast((e as Error).message, 'err'); } setCommit(false); }} />}
    </>
  );
}

function Pindah() {
  const me = useMe(); const classes = useClasses(me.activeYear?.id); const toast = useToast(); const inv = useInvalidate();
  const [sq, setSq] = useState(''); const [stu, setStu] = useState<Rec | null>(null); const [f, setF] = useState({ toClassId: '', date: new Date().toISOString().slice(0, 10), reason: '' }); const [err, setErr] = useState<string | null>(null);
  const found = useGas<Paged<Rec>>('student.list', { q: sq, page: 1, pageSize: 8 }, { enabled: sq.length >= 2 && !stu });
  const hist = useGas<{ items: Rec[] }>('transfer.history', { studentId: stu?.id }, { enabled: !!stu });
  const m = useGasMutation('transfer.student');
  const go = async () => {
    setErr(null); if (!stu) return setErr('Pilih siswa.'); if (!f.toClassId) return setErr('Pilih kelas tujuan.'); if (!f.reason.trim()) return setErr('Alasan wajib diisi.');
    try { await m.mutateAsync({ studentId: stu.id, toClassId: f.toClassId, effectiveDate: f.date, reason: f.reason.trim() }); inv('transfer.history', 'student.list', 'class.list'); toast('Siswa dipindahkan.'); setStu(null); setSq(''); setF({ ...f, reason: '' }); } catch (e) { setErr((e as Error).message); }
  };
  return (
    <div className="grid lg:grid-cols-[1fr_1fr] gap-5">
      <Card className="space-y-4"><h2 className="text-headline-sm">Pindah Kelas</h2>{err && <Notice tone="red">{err}</Notice>}
        <Field label="Siswa"><input className={inputCls} placeholder="Cari nama atau NISN..." value={stu ? stu.fullName : sq} onChange={(e) => { setStu(null); setSq(e.target.value); }} />
          {!stu && (found.data?.items ?? []).length > 0 && <ul className="mt-1 max-h-44 overflow-y-auto border border-surface-container rounded-xl">{found.data!.items.map((s) => <li key={s.id}><button type="button" className="w-full text-left px-3 py-2 hover:bg-surface-container-low text-body-md" onClick={() => setStu(s)}>{s.fullName} · {s.nisn} · {s.className}</button></li>)}</ul>}</Field>
        <Field label="Kelas Asal"><input className={inputCls} disabled value={stu?.className ?? ''} /></Field>
        <Field label="Kelas Tujuan"><Select value={f.toClassId} onChange={(v) => setF({ ...f, toClassId: v })}><option value="">Pilih kelas</option>{(classes.data?.items ?? []).filter((c) => c.id !== stu?.classId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Tanggal Efektif"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Alasan"><textarea className={textareaCls} maxLength={500} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
        <p className="text-body-sm text-on-surface-variant">Riwayat nilai dan presensi tetap melekat pada kelas lama.</p><Btn loading={m.isPending} onClick={go}>Pindahkan</Btn></Card>
      <Card><h2 className="text-headline-sm mb-3">Riwayat Pindah Kelas</h2>
        {!stu ? <p className="text-body-md text-on-surface-variant py-6 text-center">Pilih siswa untuk melihat riwayat pindah kelas.</p> : <Async q={hist} isEmpty={(d) => d.items.length === 0} empty="Belum ada riwayat pindah kelas.">{(d) => (
          <ul className="space-y-2">{d.items.map((h, i) => <li key={i} className="bg-surface-container-low rounded-xl p-3 text-body-md"><p className="font-semibold">{h.fromClassName ?? '–'} → {h.toClassName}</p><p className="text-body-sm text-on-surface-variant">{fmtDate(h.effectiveDate)} · {h.reason}</p></li>)}</ul>)}</Async>}</Card>
    </div>
  );
}

export default function NaikKelas() {
  const k = kindOf(useMe()); const [tab, setTab] = useState<'batch' | 'pindah'>('batch');
  return (<><PageHead title="Naik Kelas" right={k === 'admin' && <Seg value={tab} onChange={setTab} options={[{ v: 'batch', l: 'Batch Naik Kelas' }, { v: 'pindah', l: 'Pindah Kelas' }]} />} />{tab === 'batch' || k !== 'admin' ? <Batch canEdit={k === 'admin'} /> : <Pindah />}</>);
}
