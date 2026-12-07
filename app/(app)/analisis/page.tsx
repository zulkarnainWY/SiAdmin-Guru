'use client';
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { assignmentLabel, useAssignments, useGas, useMe } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { downloadCsv, initials } from '@/lib/format';
import { Async, Badge, Btn, Card, CardHead, Chip, Empty, PageHead, Seg, Select, TableWrap, cx, inputCls, tdCls, thCls } from '@/components/ui';
import type { Rec } from '@/lib/types';

const CAT: Record<string, ['green' | 'amber' | 'red', string]> = { mudah: ['green', 'Mudah'], sedang: ['amber', 'Sedang'], sukar: ['red', 'Sukar'] };
export default function Analisis() {
  const me = useMe(); const k = kindOf(me); const writer = k === 'guru' || k === 'wk';
  const [tab, setTab] = useState<'tp' | 'butir'>('tp');
  const as = useAssignments(writer ? { teacherId: me.profile.id } : {});
  const [aid, setAid] = useState(''); useEffect(() => { if (!aid && as.data?.items[0]) setAid(as.data.items[0].id); }, [as.data, aid]);
  const sem = me.activeSemester?.id;
  const mastery = useGas<Rec>('analysis.objectiveMastery', { assignmentId: aid, semesterId: sem }, { enabled: !!aid && !!sem && tab === 'tp' });
  const asmts = useGas<{ items: Rec[] }>('assessment.list', { assignmentId: aid, semesterId: sem }, { enabled: !!aid });
  const withItems = (asmts.data?.items ?? []).filter((a) => a.analyzeItems);
  const [asid, setAsid] = useState(''); useEffect(() => { setAsid(withItems[0]?.id ?? ''); }, [aid, asmts.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const item = useGas<Rec>('analysis.item', { assessmentId: asid }, { enabled: !!asid && tab === 'butir' && writer });
  const [tp, setTp] = useState<string>(''); const [search, setSearch] = useState(''); const [tbl, setTbl] = useState(false);
  const objs = (mastery.data?.objectives ?? []) as Rec[]; const sel = objs.find((o) => o.objectiveId === tp) ?? objs.find((o) => o.pct !== null && o.pct < 75);
  const cur = as.data?.items.find((a) => a.id === aid); const thr = 75;
  const stu = ((sel?.students ?? []) as Rec[]).filter((s) => !search || s.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <PageHead title="Analisis" badge={cur && <Chip>{assignmentLabel(cur)}</Chip>} right={<>
        <Select className="w-auto" aria-label="Penugasan" value={aid} onChange={setAid}>{(as.data?.items ?? []).map((a) => <option key={a.id} value={a.id}>{assignmentLabel(a)}</option>)}</Select>
        <Seg value={tab} onChange={setTab} options={[{ v: 'tp', l: 'Ketuntasan per TP' }, { v: 'butir', l: 'Analisis Butir' }]} /></>} />
      {tab === 'tp' ? (
        <div className="space-y-5">
          <Card><CardHead title="Ketuntasan per TP" sub={`Persentase peserta didik yang mencapai KKM (${thr}%) pada tiap Tujuan Pembelajaran`} right={<div className="flex items-center gap-2"><Badge tone="red">Ambang {thr}%</Badge><Btn small variant="soft" onClick={() => setTbl((v) => !v)}>{tbl ? 'Lihat grafik' : 'Lihat tabel'}</Btn></div>} />
            <Async q={mastery} isEmpty={() => objs.length === 0 && !mastery.isLoading} empty="Belum ada TP untuk penugasan ini.">{() => tbl ? (
              <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}>Kode TP</th><th className={thCls}>Ketuntasan</th><th className={thCls}>Status</th></tr></thead>
                <tbody>{objs.map((o) => <tr key={o.objectiveId} className="border-t border-surface-container"><td className={tdCls}>{o.code}</td><td className={tdCls}>{o.pct === null ? 'belum ada data' : `${o.pct}%`}</td><td className={tdCls}>{o.pct === null ? <Badge>Menunggu</Badge> : o.pct >= thr ? <Badge tone="green">Tuntas</Badge> : <Badge tone="red">Di bawah ambang</Badge>}</td></tr>)}</tbody></TableWrap>
            ) : (
              <div className="flex items-end gap-4 h-52 pt-4 relative" role="img" aria-label="Grafik batang ketuntasan per TP">
                <div className="absolute inset-x-0 border-t border-dashed border-error" style={{ bottom: `${(thr / 100) * 176 + 28}px` }} aria-hidden />
                {objs.map((o) => (<button key={o.objectiveId} type="button" onClick={() => setTp(o.objectiveId)} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                  <span className="text-label-md">{o.pct === null ? <em className="font-normal text-on-surface-variant">belum ada data</em> : `${o.pct}%`}</span>
                  <span className={cx('w-full max-w-[56px] rounded-t-lg', o.pct !== null && o.pct >= thr ? 'bg-primary-container' : 'bg-error/70', sel?.objectiveId === o.objectiveId && 'ring-2 ring-offset-1 ring-primary')} style={{ height: `${(o.pct ?? 0) * 1.76}px`, minHeight: o.pct === null ? 0 : 4 }} />
                  <span className="text-label-md text-on-surface-variant">{o.code}</span></button>))}</div>)}</Async></Card>
          {sel && (<Card><CardHead title={`Siswa Belum Tuntas · ${sel.code}`} sub={`${(sel.students ?? []).length} peserta didik perlu pendampingan`} />
            <input className={inputCls + ' max-w-xs mb-3'} placeholder="Cari nama siswa..." aria-label="Cari nama siswa" value={search} onChange={(e) => setSearch(e.target.value)} />
            {stu.length === 0 ? <Empty>Tidak ada siswa.</Empty> : <ul className="grid md:grid-cols-2 gap-3">{stu.map((s) => (
              <li key={s.studentId} className="flex items-center gap-3 bg-surface-container-low rounded-2xl p-3"><span className="w-9 h-9 rounded-full bg-primary-fixed text-on-primary-fixed-variant grid place-items-center text-label-md font-semibold" aria-hidden>{initials(s.name)}</span>
                <div className="flex-1"><p className="text-label-lg">{s.name}</p><p className="text-body-sm text-on-surface-variant">Kelas {s.className ?? cur?.className}{s.remedial ? ` · ${s.remedial}` : ''}</p></div><span className="text-label-lg text-error">{s.pct}%</span></li>))}</ul>}</Card>)}
        </div>
      ) : !writer ? <Card><Empty>Analisis butir hanya tersedia untuk guru pengampu.</Empty></Card> : (
        <Card><CardHead title="Analisis Butir" sub="Tingkat kesukaran dan rata-rata skor per butir soal" right={<><Select className="w-auto" aria-label="Asesmen" value={asid} onChange={setAsid}>{withItems.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</Select>
          <Btn small variant="soft" disabled={!item.data} onClick={() => downloadCsv('analisis-butir.csv', [['No Butir', 'TP', 'Rata-rata Skor (%)', 'Kategori'], ...((item.data?.items ?? []) as Rec[]).map((r) => [r.itemNo, r.objectiveCode ?? '', r.correctPct, r.category])])}><Download className="w-4 h-4" />Unduh CSV</Btn></>} />
          {withItems.length === 0 ? <Empty>Belum ada asesmen dengan analisis butir.</Empty> : <Async q={item} isEmpty={(d) => !(d.items ?? []).length} empty="Belum ada data butir.">{(d) => (
            <TableWrap><thead><tr className="bg-surface-container-low">{['No Butir', 'TP', 'Rata-rata Skor', 'Kategori'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
              <tbody>{(d.items as Rec[]).map((r) => <tr key={r.itemNo} className="border-t border-surface-container"><td className={tdCls}>{r.itemNo}</td><td className={tdCls}>{r.objectiveCode ?? '–'}</td><td className={tdCls}>{r.correctPct}%</td><td className={tdCls}><Badge tone={CAT[r.category]?.[0]}>{CAT[r.category]?.[1] ?? r.category}</Badge></td></tr>)}</tbody></TableWrap>)}</Async>}</Card>
      )}
    </>
  );
}
