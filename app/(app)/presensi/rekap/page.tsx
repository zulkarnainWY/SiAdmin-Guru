'use client';
import { useMemo, useState } from 'react';
import { useAssignments, useClasses, useGas, useMe, useSubjects } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { fmtNum, fmtPct, initials } from '@/lib/format';
import { Async, BarChartBlock, Card, CardHead, Chip, PageHead, Seg, Select, TableWrap, inputCls, tdCls, thCls } from '@/components/ui';
import type { Rec } from '@/lib/types';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export default function Rekap() {
  const me = useMe(); const k = kindOf(me);
  const [mode, setMode] = useState<'kelas' | 'siswa'>('kelas');
  const classes = useClasses(me.activeYear?.id); const subjects = useSubjects();
  const mine = useAssignments(k === 'guru' || k === 'wk' ? { teacherId: me.profile.id } : {});
  const classOpts = (k === 'guru' || k === 'wk') && mine.data ? Array.from(new Map(mine.data.items.map((a) => [a.classId, { id: a.classId, name: a.className ?? '' }])).values()) : (classes.data?.items ?? []);
  const [classId, setClassId] = useState(''); const [subjectId, setSubjectId] = useState(''); const [studentId, setStudentId] = useState('');
  const cid = classId || classOpts[0]?.id || '';
  const byClass = useAssignments(cid ? { classId: cid } : {});
  const asg = byClass.data?.items.find((a) => a.subjectId === subjectId) ?? byClass.data?.items[0];
  const sem = me.activeSemester; const yr = me.activeYear;
  const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const students = useGas<{ items: Rec[] }>('student.list', { classId: cid, page: 1, pageSize: 50 }, { enabled: mode === 'siswa' && !!cid });
  const params = { classId: cid, assignmentId: asg?.id, from: from || undefined, to: to || undefined, studentId: mode === 'siswa' ? studentId || undefined : undefined };
  const q = useGas<Rec>('attendance.recap', params, { enabled: !!cid && (mode === 'kelas' || !!studentId) });
  const months = useMemo(() => {
    const m = new Map<number, { s: number; p: number; n: number }>();
    ((q.data?.byDate ?? []) as Rec[]).forEach((r) => { const mo = new Date(r.date).getMonth(); const c = m.get(mo) ?? { s: 0, p: 0, n: 0 }; c.s += r.sessions ?? 1; c.p += r.pct ?? 0; c.n++; m.set(mo, c); });
    return Array.from(m.entries()).sort((a, b) => a[0] - b[0]).map(([mo, c]) => ({ mo, sessions: c.s, avg: c.n ? Math.round((c.p / c.n) * 10) / 10 : 0 }));
  }, [q.data]);
  return (
    <>
      <PageHead title="Rekap Presensi" badge={yr && <Chip>{yr.name}</Chip>} right={<Seg value={mode} onChange={setMode} options={[{ v: 'kelas', l: 'Per Kelas' }, { v: 'siswa', l: 'Per Siswa' }]} />} />
      <Card className="mb-5 flex flex-wrap gap-3 items-end">
        <label className="text-label-lg">Kelas<Select className="mt-1.5 w-auto min-w-[120px]" value={cid} onChange={(v) => { setClassId(v); setStudentId(''); }}>{classOpts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></label>
        <label className="text-label-lg">Mapel<Select className="mt-1.5 w-auto min-w-[160px]" value={asg?.subjectId ?? ''} onChange={setSubjectId}>{(byClass.data?.items ?? []).map((a) => <option key={a.id} value={a.subjectId}>{a.subjectName ?? subjects.data?.items.find((s) => s.id === a.subjectId)?.name}</option>)}</Select></label>
        {mode === 'siswa' && <label className="text-label-lg">Siswa<Select className="mt-1.5 w-auto min-w-[200px]" value={studentId} onChange={setStudentId}><option value="">Pilih siswa</option>{(students.data?.items ?? []).map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</Select></label>}
        <label className="text-label-lg">Dari<input type="date" className={inputCls + ' mt-1.5 w-auto'} min={sem ? undefined : undefined} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-label-lg">Sampai<input type="date" className={inputCls + ' mt-1.5 w-auto'} value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </Card>
      {mode === 'siswa' && !studentId ? <Card><p className="py-6 text-center text-on-surface-variant">Pilih siswa untuk melihat rekap kehadiran.</p></Card> : (
        <div className="grid lg:grid-cols-[1fr_340px] gap-5">
          <Card><CardHead title="Daftar Kehadiran Siswa" sub={`Rekapitulasi sesi tatap muka kelas ${classOpts.find((c) => c.id === cid)?.name ?? ''} · Mata Pelajaran ${asg?.subjectName ?? ''}`} />
            <Async q={q} isEmpty={(d) => !d.rows?.length} empty="Belum ada sesi presensi yang final pada periode ini.">
              {(d) => <>
                <TableWrap><thead><tr className="bg-surface-container-low">{['Nama Siswa', 'Sesi Final', 'H', 'S', 'I', 'A', '% Kehadiran'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
                  <tbody>{(d.rows as Rec[]).map((r) => (
                    <tr key={r.studentId} className="border-t border-surface-container">
                      <td className={tdCls}><span className="inline-flex items-center gap-2"><span className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed-variant grid place-items-center text-label-sm font-semibold" aria-hidden>{initials(r.name)}</span>{r.name}</span></td>
                      <td className={tdCls}>{r.sessions}{r.autoFinalized ? ' ✱' : ''}</td><td className={tdCls}>{r.H}</td><td className={tdCls}>{r.S}</td><td className={tdCls}>{r.I}</td><td className={tdCls}>{r.A}</td>
                      <td className={tdCls + ' font-semibold'}>{fmtPct(r.pct)}</td></tr>))}</tbody></TableWrap>
                <p className="text-body-sm text-on-surface-variant mt-3">✱ difinalisasi otomatis · Menampilkan {d.rows.length} siswa</p></>}
            </Async></Card>
          <Card className="h-fit"><CardHead title="Kehadiran per Bulan" sub="Persentase rata-rata kelas" />
            {months.length === 0 ? <p className="text-body-md text-on-surface-variant">Belum ada data.</p> : <>
              <BarChartBlock colHead={['Bulan', 'Rata-rata']} rows={months.map((m) => ({ label: BULAN[m.mo], value: m.avg }))} />
              <p className="text-label-lg mt-4">Rata-rata Semester <span className="float-right">{fmtNum(months.reduce((s, m) => s + m.avg, 0) / months.length, 1)}%</span></p></>}</Card>
        </div>)}
    </>
  );
}
