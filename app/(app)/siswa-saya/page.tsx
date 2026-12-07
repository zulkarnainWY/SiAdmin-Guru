'use client';
import { useState } from 'react';
import { useGas, useMe } from '@/lib/hooks';
import { fmtPct, termLabel } from '@/lib/format';
import { Async, Badge, BarChartBlock, Card, CardHead, Empty, PageHead, Seg, Select, TableWrap, tdCls, thCls } from '@/components/ui';
import ScheduleGrid from '@/components/ScheduleGrid';
import type { Rec, ScheduleRow } from '@/lib/types';

const label = (p: number) => (p >= 95 ? 'Sangat Baik' : p >= 85 ? 'Baik' : p >= 75 ? 'Cukup' : 'Perlu Perhatian');
export default function SiswaSaya() {
  const me = useMe(); const sem = me.activeSemester;
  const [tab, setTab] = useState<'nilai' | 'hadir' | 'jadwal'>('nilai'); const [subj, setSubj] = useState('');
  const scores = useGas<Rec>('myScores.get', { semesterId: sem?.id }, { enabled: tab === 'nilai' && !!sem });
  const att = useGas<Rec>('attendance.myRecap', { semesterId: sem?.id }, { enabled: tab === 'hadir' && !!sem });
  const sch = useGas<{ items: ScheduleRow[] }>('schedule.list', {}, { enabled: tab === 'jadwal' });
  return (
    <>
      <PageHead title="Siswa Saya" sub={`${me.profile.fullName} · Semester ${termLabel(sem?.term)} ${me.activeYear?.name ?? ''}`} right={<Seg value={tab} onChange={setTab} options={[{ v: 'nilai', l: 'Nilai' }, { v: 'hadir', l: 'Kehadiran' }, { v: 'jadwal', l: 'Jadwal' }]} />} />
      {tab === 'nilai' && <Async q={scores} isEmpty={(d) => !(d.subjects ?? []).length} empty="Nilai belum tersedia.">{(d) => { const subs = d.subjects as Rec[]; const cur = subs.find((s) => s.subject === subj) ?? subs[0]; return (
        <div className="grid lg:grid-cols-[1fr_340px] gap-5">
          <Card><CardHead title="Nilai Akhir per Mata Pelajaran" /><TableWrap><thead><tr className="bg-surface-container-low">{['Mapel', 'Nilai Akhir', 'KKM', 'Status'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
            <tbody>{subs.map((s) => (<tr key={s.subject} className="border-t border-surface-container"><td className={tdCls}>{s.subject}</td><td className={tdCls + ' font-semibold'}>{s.finalScore ?? '–'}</td><td className={tdCls}>{s.kkm}</td><td className={tdCls}>{s.finalScore === null ? '–' : <Badge tone={s.finalScore >= s.kkm ? 'green' : 'red'}>{s.finalScore >= s.kkm ? 'Tuntas' : 'Belum Tuntas'}</Badge>}</td></tr>))}</tbody></TableWrap></Card>
          <Card className="h-fit"><CardHead title={`Capaian per TP · ${cur?.subject ?? ''}`} right={<Select className="w-auto h-9" aria-label="Mapel" value={cur?.subject ?? ''} onChange={setSubj}>{subs.map((s) => <option key={s.subject} value={s.subject}>{s.subject}</option>)}</Select>} />
            <BarChartBlock colHead={['TP', 'Capaian']} rows={((cur?.objectives ?? []) as Rec[]).map((o) => ({ label: o.code, value: o.pct }))} /></Card></div>); }}</Async>}
      {tab === 'hadir' && <Async q={att}>{(d) => { const s = d.summary ?? {}; return (
        <div className="grid lg:grid-cols-[320px_1fr] gap-5"><Card><CardHead title="Kehadiran" /><p className="text-headline-lg">{fmtPct(s.pct)}</p><Badge tone="green">{label(s.pct ?? 0)}</Badge>
          <div className="grid grid-cols-2 gap-2 mt-4">{[['Hadir (H)', s.H], ['Sakit (S)', s.S], ['Izin (I)', s.I], ['Alpa (A)', s.A]].map(([n, v]) => <div key={String(n)} className="bg-surface-container-low rounded-xl p-3"><p className="text-body-sm text-on-surface-variant">{n}</p><p className="text-label-lg font-semibold">{v ?? 0}</p></div>)}</div></Card>
          <Card><CardHead title="Rincian per Mata Pelajaran" />{(d.items ?? []).length === 0 ? <Empty>Belum ada data kehadiran.</Empty> : <TableWrap><thead><tr className="bg-surface-container-low">{['Mapel', 'H', 'S', 'I', 'A', '%'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
            <tbody>{(d.items as Rec[]).map((r, i) => <tr key={i} className="border-t border-surface-container"><td className={tdCls}>{r.subject}</td><td className={tdCls}>{r.H}</td><td className={tdCls}>{r.S}</td><td className={tdCls}>{r.I}</td><td className={tdCls}>{r.A}</td><td className={tdCls}>{fmtPct(r.pct)}</td></tr>)}</tbody></TableWrap>}</Card></div>); }}</Async>}
      {tab === 'jadwal' && <Card><Async q={sch} isEmpty={(d) => d.items.length === 0} empty="Belum ada jadwal.">{(d) => <ScheduleGrid items={d.items} showTeacher />}</Async></Card>}
    </>
  );
}
