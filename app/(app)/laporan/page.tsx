'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { callGas } from '@/lib/gas';
import { useAssignments, useClasses, useMe, useToast } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { REPORTS } from '@/lib/reports';
import { downloadXlsx } from '@/lib/format';
import { Btn, Card, Field, PageHead, Select, cx, inputCls } from '@/components/ui';
import type { Rec } from '@/lib/types';

export default function Laporan() {
  const me = useMe(); const k = kindOf(me); const router = useRouter(); const toast = useToast();
  const types = REPORTS.filter((r) => r.roles.includes(k));
  const [type, setType] = useState(types[0]?.key ?? '');
  const t = types.find((r) => r.key === type) ?? types[0];
  const teacher = k === 'guru' || k === 'wk';
  const mine = useAssignments(teacher ? { teacherId: me.profile.id } : {}); const classes = useClasses(me.activeYear?.id);
  const classOpts = teacher && mine.data ? Array.from(new Map(mine.data.items.map((a) => [a.classId, { id: a.classId, name: a.className ?? '' }])).values()) : (classes.data?.items ?? []);
  const [classId, setClassId] = useState(''); const [assignmentId, setAssignmentId] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [busy, setBusy] = useState(false);
  const cid = classId || classOpts[0]?.id || '';
  const byClass = useAssignments(cid && k !== 'siswa' ? { classId: cid } : {});
  const needsClass = k !== 'siswa' && !['rekap_perangkat', 'rekap_kepatuhan'].includes(t?.key ?? '');
  const params = (): Record<string, string> => { const p: Record<string, string> = {}; if (needsClass && cid) p.classId = cid; if (assignmentId) p.assignmentId = assignmentId; if (from) p.from = from; if (to) p.to = to; if (me.activeSemester) p.semesterId = me.activeSemester.id; return p; };
  const preview = () => router.push(`/laporan/cetak?${new URLSearchParams({ type: t.key, ...params() })}`);
  const xlsx = async () => {
    setBusy(true);
    try {
      const d = await callGas<Rec>('report.data', { type: t.key, params: params() });
      const cols = (d.columns ?? []) as { key: string; label: string }[];
      await downloadXlsx(`${t.key}.xlsx`, [{ name: t.label, rows: [cols.map((c) => c.label), ...((d.rows ?? []) as Rec[]).map((r) => cols.map((c) => r[c.key]))] }]);
      await callGas('report.logExport', { type: t.key, format: 'xlsx', params: params() }).catch(() => undefined);
    } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHead title="Laporan" sub="Pilih jenis laporan, atur parameter, lalu pratinjau atau unduh." />
      <div className="grid lg:grid-cols-[320px_1fr] gap-5">
        <Card className="h-fit !p-3"><ul role="listbox" aria-label="Jenis laporan" className="space-y-1">{types.map((r) => (
          <li key={r.key}><button type="button" role="option" aria-selected={t?.key === r.key} onClick={() => setType(r.key)} className={cx('w-full text-left rounded-xl px-4 py-3', t?.key === r.key ? 'bg-primary-fixed text-on-primary-fixed-variant' : 'hover:bg-surface-container-low')}><span className="block text-label-lg font-semibold">{r.label}</span><span className="block text-body-sm opacity-80">{r.desc}</span></button></li>))}</ul></Card>
        <Card className="space-y-4">{t && <><div><h2 className="text-headline-sm">{t.label}</h2><p className="text-body-md text-on-surface-variant">{t.desc}</p></div>
          {needsClass && <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Kelas"><Select value={cid} onChange={(v) => { setClassId(v); setAssignmentId(''); }}>{classOpts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            {['jurnal', 'presensi', 'buku_nilai', 'analisis_tp'].includes(t.key) && <Field label="Mapel"><Select value={assignmentId} onChange={setAssignmentId}><option value="">Semua Mapel</option>{(byClass.data?.items ?? []).map((a) => <option key={a.id} value={a.id}>{a.subjectName}</option>)}</Select></Field>}</div>}
          {['jurnal', 'presensi', 'catatan_sikap'].includes(t.key) || k === 'siswa' ? <Field label="Periode"><div className="flex items-center gap-2"><input type="date" aria-label="Dari" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} /><span>–</span><input type="date" aria-label="Sampai" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} /></div></Field> : null}
          <div className="flex flex-wrap gap-2 pt-2"><Btn onClick={preview} disabled={needsClass && !cid}><Printer className="w-4 h-4" />Pratinjau Cetak</Btn><Btn variant="soft" loading={busy} onClick={xlsx} disabled={needsClass && !cid}><FileSpreadsheet className="w-4 h-4" />Unduh Excel (.xlsx)</Btn></div></>}</Card>
      </div>
    </>
  );
}
