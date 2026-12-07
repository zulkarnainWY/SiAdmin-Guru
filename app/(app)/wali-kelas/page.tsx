'use client';
import { useEffect, useState } from 'react';
import { callGas } from '@/lib/gas';
import { useAssignments, useClasses, useGas, useGasMutation, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { useQuery } from '@tanstack/react-query';
import { fmtDate, fmtNum, fmtPct, initials, termLabel } from '@/lib/format';
import { Async, Badge, Btn, Card, CardHead, Chip, Empty, Notice, PageHead, Seg, Select, TableWrap, tdCls, thCls } from '@/components/ui';
import type { Assignment, Paged, Rec } from '@/lib/types';

function RekapNilai({ classId, assignments }: { classId: string; assignments: Assignment[] }) {
  const me = useMe(); const sem = me.activeSemester?.id;
  const q = useQuery({
    queryKey: ['wali.nilai', classId, assignments.map((a) => a.id)], enabled: !!sem && assignments.length > 0, staleTime: 30_000, retry: false,
    queryFn: async () => {
      const cols = assignments.map((a) => a.subjectName ?? a.subjectCode ?? '');
      const by = new Map<string, Rec>();
      for (const a of assignments) {
        const g = await callGas<Rec>('gradebook.get', { assignmentId: a.id, semesterId: sem });
        ((g.rows ?? []) as Rec[]).forEach((r) => { const e = by.get(r.studentId) ?? { studentId: r.studentId, name: r.name, scores: {} as Rec }; e.scores[a.subjectName ?? a.subjectCode ?? ''] = r.finalScore; by.set(r.studentId, e); });
      }
      const rows = Array.from(by.values()).map((r): Rec => { const v = Object.values(r.scores).filter((x) => typeof x === 'number') as number[]; return { ...r, avg: v.length ? v.reduce((s, x) => s + x, 0) / v.length : null }; }).sort((a, b) => a.name.localeCompare(b.name));
      return { cols, rows };
    },
  });
  return (
    <Card><CardHead title="Rekap Nilai Kelas" sub="Nilai akhir seluruh mata pelajaran" />
      <Async q={q} isEmpty={(d) => d.rows.length === 0} empty="Nilai belum tersedia.">{(d) => (
        <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}>Nama Siswa</th>{d.cols.map((c) => <th key={c} className={thCls}>{c}</th>)}<th className={thCls}>Rata-rata</th></tr></thead>
          <tbody>{d.rows.map((r) => <tr key={r.studentId} className="border-t border-surface-container"><td className={tdCls}><span className="inline-flex items-center gap-2"><span className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed-variant grid place-items-center text-label-sm font-semibold" aria-hidden>{initials(r.name)}</span>{r.name}</span></td>{d.cols.map((c) => <td key={c} className={tdCls}>{r.scores[c] ?? '–'}</td>)}<td className={tdCls + ' font-semibold'}>{fmtNum(r.avg, 1)}</td></tr>)}</tbody></TableWrap>)}</Async></Card>
  );
}
function Kehadiran({ classId }: { classId: string }) {
  const q = useGas<Rec>('attendance.recap', { classId }, { enabled: !!classId });
  return (<Card><CardHead title="Ringkasan Kehadiran Kelas" /><Async q={q} isEmpty={(d) => !(d.rows ?? []).length} empty="Belum ada sesi presensi yang final.">{(d) => (
    <TableWrap><thead><tr className="bg-surface-container-low">{['Nama Siswa', 'H', 'S', 'I', 'A', '% Kehadiran'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>{(d.rows as Rec[]).map((r) => <tr key={r.studentId} className="border-t border-surface-container"><td className={tdCls}>{r.name}</td><td className={tdCls}>{r.H}</td><td className={tdCls}>{r.S}</td><td className={tdCls}>{r.I}</td><td className={tdCls}>{r.A}</td><td className={tdCls + ' font-semibold'}>{fmtPct(r.pct)}</td></tr>)}</tbody></TableWrap>)}</Async></Card>);
}
function Sikap({ classId }: { classId: string }) {
  const q = useGas<Paged<Rec>>('behavior.list', { classId, page: 1, pageSize: 20 }, { enabled: !!classId });
  const tone: Record<string, 'green' | 'amber' | 'red'> = { positif: 'green', pembinaan: 'amber', kejadian_khusus: 'red' };
  return (<Card><CardHead title="Catatan Sikap Terbaru" /><Async q={q} isEmpty={(d) => d.items.length === 0} empty="Belum ada catatan sikap.">{(d) => (
    <ul className="space-y-3">{d.items.map((n) => <li key={n.id} className="bg-surface-container-low rounded-2xl p-3"><div className="flex justify-between"><span className="text-label-lg font-semibold">{n.studentName}</span><Badge tone={tone[n.category]}>{String(n.category).replace('_', ' ')}</Badge></div><p className="text-body-md">{n.title}</p><p className="text-body-sm text-on-surface-variant">{fmtDate(n.date)} · {n.authorName}</p></li>)}</ul>)}</Async></Card>);
}
const DEC: [string, string][] = [['naik', 'Naik Kelas'], ['tinggal', 'Tinggal Kelas'], ['lulus', 'Lulus'], ['pindah_keluar', 'Pindah Keluar']];
function Usulan({ classId }: { classId: string }) {
  const toast = useToast(); const inv = useInvalidate();
  const batchId = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('batch') ?? undefined : undefined;
  const q = useGas<Rec>('promotion.batch.get', { batchId, classId }, { enabled: !!classId });
  const classes = useClasses(q.data?.batch?.toYearId);
  const [rows, setRows] = useState<Rec[]>([]);
  useEffect(() => { if (q.data) setRows((q.data.items ?? []) as Rec[]); }, [q.data]);
  const save = useGasMutation('promotion.item.save');
  const draft = q.data?.batch?.status === 'draft';
  const upd = (i: number, p: Rec) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <Card><CardHead title="Usulan Naik Kelas" sub={q.data?.batch ? `Batch ${q.data.batch.fromYearName ?? ''} → ${q.data.batch.toYearName ?? ''}` : undefined} right={q.data?.batch && <Badge tone={draft ? 'amber' : 'green'}>{draft ? 'Draf' : 'Disahkan'}</Badge>} />
      <Async q={q} isEmpty={(d) => !d.batch} empty="Belum ada batch naik kelas. Admin perlu membuat batch terlebih dahulu.">{() => (<>
        <TableWrap><thead><tr className="bg-surface-container-low">{['Siswa', 'Keputusan', 'Kelas Tujuan', 'Catatan'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r.studentId} className="border-t border-surface-container"><td className={tdCls}>{r.name}</td>
            <td className={tdCls}><Select className="h-9" disabled={!draft} aria-label={`Keputusan ${r.name}`} value={r.decision ?? ''} onChange={(v) => upd(i, { decision: v })}><option value="">Pilih</option>{DEC.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></td>
            <td className={tdCls}><Select className="h-9" disabled={!draft || r.decision !== 'naik' && r.decision !== 'tinggal'} aria-label={`Kelas tujuan ${r.name}`} value={r.toClassId ?? ''} onChange={(v) => upd(i, { toClassId: v })}><option value="">—</option>{(classes.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></td>
            <td className={tdCls}><input className="h-9 w-full min-w-[160px] rounded-lg bg-surface-container-low px-2 text-body-sm" disabled={!draft} aria-label={`Catatan ${r.name}`} value={r.note ?? ''} onChange={(e) => upd(i, { note: e.target.value })} /></td></tr>)}</tbody></TableWrap>
        {draft && <div className="flex justify-end mt-4"><Btn loading={save.isPending} onClick={async () => { try { await save.mutateAsync({ batchId: q.data!.batch.id, items: rows.filter((r) => r.decision).map((r) => ({ studentId: r.studentId, decision: r.decision, toClassId: r.toClassId || undefined, note: r.note || undefined })) }); inv('promotion.batch.get'); toast('Usulan disimpan.'); } catch (e) { toast((e as Error).message, 'err'); } }}>Simpan Usulan</Btn></div>}</>)}</Async></Card>
  );
}

export default function WaliKelas() {
  const me = useMe(); const classes = useClasses(me.activeYear?.id);
  const cid = me.homeroomClassId ?? '';
  const className = me.homeroomClassName ?? classes.data?.items.find((c) => c.id === cid)?.name ?? '';
  const as = useAssignments({ classId: cid }); const [tab, setTab] = useState<'nilai' | 'hadir' | 'sikap' | 'usulan'>('nilai');
  const studs = useGas<Paged<Rec>>('student.list', { classId: cid, page: 1, pageSize: 1 }, { enabled: !!cid });
  if (!cid) return <Notice tone="amber">Anda bukan wali kelas pada tahun ajaran aktif.</Notice>;
  return (
    <>
      <PageHead title={`Kelas Perwalian · ${className}`} sub={`${me.activeYear?.name ?? ''} · ${termLabel(me.activeSemester?.term)}`} badge={<Chip>{studs.data?.total ?? 0} Siswa</Chip>} right={<Seg value={tab} onChange={setTab} options={[{ v: 'nilai', l: 'Rekap Nilai' }, { v: 'hadir', l: 'Kehadiran' }, { v: 'sikap', l: 'Catatan Sikap' }, { v: 'usulan', l: 'Usulan Naik Kelas' }]} />} />
      {tab === 'nilai' && <div className="space-y-5"><RekapNilai classId={cid} assignments={as.data?.items ?? []} /><div className="grid lg:grid-cols-2 gap-5"><Kehadiran classId={cid} /><Sikap classId={cid} /></div></div>}
      {tab === 'hadir' && <Kehadiran classId={cid} />}
      {tab === 'sikap' && <Sikap classId={cid} />}
      {tab === 'usulan' && <Usulan classId={cid} />}
    </>
  );
}
