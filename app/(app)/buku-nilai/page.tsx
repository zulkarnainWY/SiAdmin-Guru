'use client';
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { assignmentLabel, useAssignments, useGas, useGasMutation, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { fmtNum, termLabel } from '@/lib/format';
import { Async, Badge, Btn, Card, CardHead, Chip, FilterChips, Notice, PageHead, Select, TableWrap, cx, inputCls, tdCls, thCls } from '@/components/ui';
import type { Rec } from '@/lib/types';

const CATS: [string, string][] = [['formatif', 'Formatif'], ['sumatif', 'Sumatif'], ['sts', 'STS'], ['sas', 'SAS'], ['praktik', 'Praktik'], ['tugas', 'Tugas']];
export default function BukuNilai() {
  const me = useMe(); const k = kindOf(me); const toast = useToast(); const inv = useInvalidate();
  const writer = k === 'guru' || k === 'wk';
  const as = useAssignments(writer ? { teacherId: me.profile.id } : {});
  const [aid, setAid] = useState(''); useEffect(() => { if (!aid && as.data?.items[0]) setAid(as.data.items[0].id); }, [as.data, aid]);
  const sem = me.activeSemester?.id;
  const gb = useGas<Rec>('gradebook.get', { assignmentId: aid, semesterId: sem }, { enabled: !!aid && !!sem });
  const gw = useGas<Rec>('gradeWeights.get', { assignmentId: aid, semesterId: sem }, { enabled: !!aid && !!sem });
  const [w, setW] = useState<Record<string, number>>({}); const [kkm, setKkm] = useState(75);
  useEffect(() => { if (gw.data) { setW(gw.data.weights ?? {}); setKkm(Number(gw.data.kkm ?? 75)); } }, [gw.data]);
  const total = CATS.reduce((s, [c]) => s + (Number(w[c]) || 0), 0);
  const save = useGasMutation('gradeWeights.save');
  const [flt, setFlt] = useState('all'); const [search, setSearch] = useState(''); const [sort, setSort] = useState<{ key: 'name' | 'finalScore'; dir: 1 | -1 }>({ key: 'name', dir: 1 });
  const rows = useMemo(() => {
    let r = ((gb.data?.rows ?? []) as Rec[]).filter((x) => (!search || x.name.toLowerCase().includes(search.toLowerCase())) && (flt === 'all' || (flt === 'tuntas') === (x.status === 'tuntas')));
    r = [...r].sort((a, b) => (sort.key === 'name' ? a.name.localeCompare(b.name) : (a.finalScore ?? 0) - (b.finalScore ?? 0)) * sort.dir); return r;
  }, [gb.data, flt, search, sort]);
  const cur = as.data?.items.find((a) => a.id === aid);
  const sortBtn = (key: 'name' | 'finalScore', l: string) => <button type="button" className="inline-flex items-center gap-1" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}>{l}<ArrowUpDown className="w-3.5 h-3.5" aria-hidden /></button>;
  const cols: [string, string][] = ((gb.data?.columns ?? []) as (string | Rec)[]).map((c) => (typeof c === 'string' ? [c, CATS.find((x) => x[0] === c)?.[1] ?? c] : [c.key, c.label]));
  const submit = async () => {
    if (total !== 100) return toast('Total bobot harus 100%.', 'err');
    try { await save.mutateAsync({ assignmentId: aid, semesterId: sem, weights: w, kkm: Number(kkm) }); inv('gradebook.get', 'gradeWeights.get'); toast('Pengaturan bobot dan KKM berhasil disimpan.'); } catch (e) { toast((e as Error).message, 'err'); }
  };
  return (
    <>
      <PageHead title="Buku Nilai" badge={<><Chip>{cur ? assignmentLabel(cur) : ''}</Chip><Chip>Semester {termLabel(me.activeSemester?.term)}</Chip></>} right={<Select className="w-auto" aria-label="Penugasan" value={aid} onChange={setAid}>{(as.data?.items ?? []).map((a) => <option key={a.id} value={a.id}>{assignmentLabel(a)}</option>)}</Select>} />
      <div className="grid lg:grid-cols-[1fr_300px] gap-5">
        <Card><CardHead title="Daftar Nilai Siswa" sub={`Rekapitulasi nilai asesmen mata pelajaran ${cur?.subjectName ?? ''} Kelas ${cur?.className ?? ''}`} right={<Badge>{(gb.data?.rows ?? []).length} Siswa</Badge>} />
          <div className="flex flex-wrap gap-3 mb-3"><input className={inputCls + ' max-w-xs'} placeholder="Cari nama siswa..." aria-label="Cari nama siswa" value={search} onChange={(e) => setSearch(e.target.value)} /><FilterChips value={flt} onChange={setFlt} options={[{ v: 'all', l: 'Semua' }, { v: 'tuntas', l: 'Tuntas' }, { v: 'belum', l: 'Belum Tuntas' }]} /></div>
          <Async q={gb} isEmpty={(d) => !(d.rows ?? []).length} empty="Nilai belum tersedia.">{(d) => (
            <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}>{sortBtn('name', 'Nama Siswa')}</th>{cols.map(([, l]) => <th key={l} className={thCls}>{l}</th>)}<th className={thCls}>{sortBtn('finalScore', 'Nilai Akhir')}</th><th className={thCls}>Status</th></tr></thead>
              <tbody>{rows.map((r) => (<tr key={r.studentId} className="border-t border-surface-container"><td className={tdCls}>{r.name}</td>
                {cols.map(([key]) => <td key={key} className={cx(tdCls, r.scores?.[key] !== undefined && r.scores[key] < kkm && 'text-error')}>{r.scores?.[key] ?? '–'}</td>)}
                <td className={tdCls + ' font-semibold'}>{r.finalScore ?? '–'}</td><td className={tdCls}><Badge tone={r.status === 'tuntas' ? 'green' : 'red'}>{r.status === 'tuntas' ? 'Tuntas' : 'Belum Tuntas'}</Badge></td></tr>))}
                <tr className="border-t-2 border-surface-container bg-surface-container-low"><td className={tdCls + ' font-semibold'} colSpan={cols.length + 1}>Rata-rata Nilai Kelas</td><td className={tdCls + ' font-semibold'} colSpan={2}>{fmtNum(d.classAvg, 1)}</td></tr></tbody></TableWrap>)}</Async></Card>
        <Card className="h-fit space-y-3"><CardHead title="Bobot Kategori" sub="Persentase komponen nilai akhir" />
          {CATS.map(([c, l]) => <label key={c} className="flex items-center justify-between gap-3 text-label-lg">{l}<span className="flex items-center gap-1.5"><input type="number" min={0} max={100} disabled={!writer} className={inputCls + ' h-9 w-20'} value={w[c] ?? 0} onChange={(e) => setW({ ...w, [c]: Number(e.target.value) })} />%</span></label>)}
          <div className="flex justify-between text-label-lg pt-2 border-t border-surface-container"><span>Total {total}%</span><Badge tone={total === 100 ? 'green' : 'red'}>{total === 100 ? 'Valid' : 'Harus 100%'}</Badge></div>
          <label className="flex items-center justify-between gap-3 text-label-lg">KKM<input type="number" min={0} max={100} disabled={!writer} className={inputCls + ' h-9 w-20'} value={kkm} onChange={(e) => setKkm(Number(e.target.value))} /></label>
          {writer ? <Btn className="w-full" loading={save.isPending} disabled={total !== 100} onClick={submit}>Simpan</Btn> : <Notice tone="blue">Hanya guru pengampu yang dapat mengubah bobot.</Notice>}</Card>
      </div>
    </>
  );
}
