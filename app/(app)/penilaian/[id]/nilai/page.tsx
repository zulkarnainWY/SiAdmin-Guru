'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Download } from 'lucide-react';
import { callGas } from '@/lib/gas';
import { useGas, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { downloadXlsx, fmtDate, initials, termLabel } from '@/lib/format';
import { Async, Btn, Card, FilterChips, Notice, cx, inputCls, thCls, tdCls, TableWrap } from '@/components/ui';
import type { Rec } from '@/lib/types';

type R = { studentId: string; name: string; score: string; remedial: string; items: string[]; dirty?: boolean };
const num = (s: string) => (s === '' ? null : Number(s));
export default function Nilai() {
  const { id } = useParams<{ id: string }>(); const me = useMe(); const toast = useToast(); const inv = useInvalidate();
  const meta = useGas<{ items: Rec[] }>('assessment.list', {});
  const a = meta.data?.items.find((x) => x.id === id);
  const sheet = useGas<Rec>('score.sheet', { assessmentId: id });
  const kkmQ = useGas<Rec>('gradeWeights.get', { assignmentId: a?.assignmentId, semesterId: a?.semesterId ?? me.activeSemester?.id }, { enabled: !!a });
  const settings = useGas<Rec>('settings.get', {}, { staleTime: 60_000 });
  const kkm = Number(kkmQ.data?.kkm ?? settings.data?.kkmDefault ?? 75);
  const itemDefs = (a?.items ?? []) as Rec[]; const nItems = a?.analyzeItems ? itemDefs.length : 0;
  const max = Number(a?.maxScore ?? 100);
  const [rows, setRows] = useState<R[]>([]); const [flt, setFlt] = useState('all'); const [search, setSearch] = useState(''); const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!sheet.data) return;
    setRows((sheet.data.roster as Rec[]).map((r) => ({ studentId: r.studentId, name: r.name, score: r.score ?? '', remedial: r.remedialScore ?? '', items: Array.from({ length: nItems }, (_, i) => String(r.itemScores?.[i + 1] ?? r.itemScores?.[i] ?? '')) })));
  }, [sheet.data, nItems]);
  const eff = (r: R) => { const s = num(r.score), m = num(r.remedial); return s === null && m === null ? null : Math.max(s ?? 0, m ?? 0); }; // Q4: nilai efektif = maksimum
  const bad = (v: string) => v !== '' && (isNaN(Number(v)) || Number(v) < 0 || Number(v) > max);
  const upd = (i: number, p: Partial<R>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...p, dirty: true } : r)));
  const setItem = (i: number, k: number, v: string) => setRows((rs) => rs.map((r, j) => {
    if (j !== i) return r; const items = r.items.map((x, n) => (n === k ? v : x));
    const itemMaxSum = itemDefs.reduce((s, d) => s + Number(d.maxScore ?? 0), 0);
    const score = itemMaxSum === max && items.some((x) => x !== '') ? String(items.reduce((s, x) => s + (Number(x) || 0), 0)) : r.score;
    return { ...r, items, score, dirty: true };
  }));
  const shown = useMemo(() => rows.filter((r) => (!search || r.name.toLowerCase().includes(search.toLowerCase())) && (flt === 'all' || (flt === 'tuntas' ? (eff(r) ?? -1) >= kkm : eff(r) !== null && (eff(r) as number) < kkm))), [rows, flt, search, kkm]);
  const filled = rows.filter((r) => r.score !== '').length; const tuntas = rows.filter((r) => (eff(r) ?? -1) >= kkm).length;
  const invalid = rows.some((r) => bad(r.score) || bad(r.remedial) || r.items.some((x, k) => x !== '' && (isNaN(Number(x)) || Number(x) < 0 || Number(x) > Number(itemDefs[k]?.maxScore ?? max))));
  const saveAll = async () => {
    if (invalid) return toast(`Nilai harus antara 0 dan ${max}`, 'err');
    const dirty = rows.filter((r) => r.dirty); if (!dirty.length) return toast('Tidak ada perubahan.');
    setSaving(true);
    try {
      for (let i = 0; i < dirty.length; i += 60) { // maks 60 baris per request
        const chunk = dirty.slice(i, i + 60);
        await callGas('score.saveBulk', { assessmentId: id, rows: chunk.map((r) => ({ studentId: r.studentId, score: num(r.score) ?? undefined, remedialScore: num(r.remedial) ?? undefined, itemScores: nItems ? Object.fromEntries(r.items.map((x, k) => [k + 1, num(x)] as const).filter(([, v]) => v !== null)) : undefined })) });
      }
      inv('score.sheet', 'assessment.list', 'gradebook.get'); setRows((rs) => rs.map((r) => ({ ...r, dirty: false }))); toast('Semua nilai berhasil disimpan.');
    } catch (e) { toast((e as Error).message, 'err'); } finally { setSaving(false); }
  };
  const exportX = () => downloadXlsx(`nilai-${(a?.title ?? 'asesmen').replace(/\W+/g, '-')}.xlsx`, [{ name: 'Nilai', rows: [['No', 'Nama', 'Nilai', 'Remedial', 'Nilai Efektif', ...Array.from({ length: nItems }, (_, i) => `Butir ${i + 1}`)], ...rows.map((r, i) => [i + 1, r.name, r.score, r.remedial, eff(r) ?? '', ...r.items])] }]);
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-body-sm text-on-surface-variant mb-2"><Link href="/penilaian" className="hover:underline">Penilaian</Link> › Input Nilai</nav>
      <div className="mb-5"><h1 className="text-headline-lg-mobile md:text-headline-lg">{a?.title ?? 'Input Nilai'} · {a?.subjectName} {a?.className}</h1>
        <p className="text-body-md text-on-surface-variant">Skor maksimum {max} · Tahun Ajaran {me.activeYear?.name} · Semester {termLabel(me.activeSemester?.term)}{a?.date ? ` · ${fmtDate(a.date)}` : ''}</p></div>
      <Card>
        <div className="flex flex-wrap gap-3 items-center mb-3">
          <input className={inputCls + ' max-w-xs'} placeholder="Cari nama siswa..." aria-label="Cari nama siswa" value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterChips value={flt} onChange={setFlt} options={[{ v: 'all', l: 'Semua' }, { v: 'tuntas', l: 'Tuntas' }, { v: 'belum', l: 'Belum Tuntas' }]} />
          <Btn small variant="soft" className="ml-auto" onClick={exportX}><Download className="w-4 h-4" />Ekspor Excel</Btn></div>
        <p className="text-body-sm text-on-surface-variant mb-2">Klik sel angka untuk mengubah nilai secara langsung</p>
        <Async q={sheet} isEmpty={() => rows.length === 0 && !sheet.isLoading && (sheet.data?.roster ?? []).length === 0} empty="Belum ada siswa aktif pada kelas ini.">{() => (
          <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}>No</th><th className={thCls}>Nama Siswa</th><th className={thCls}>Nilai</th><th className={thCls}>Remedial</th><th className={thCls}>Nilai Efektif</th>{Array.from({ length: nItems }, (_, i) => <th key={i} className={thCls}>Butir {i + 1}</th>)}</tr></thead>
            <tbody>{shown.map((r) => { const i = rows.indexOf(r); const e = eff(r);
              return (<tr key={r.studentId} className="border-t border-surface-container">
                <td className={tdCls}>{i + 1}</td><td className={tdCls}><span className="inline-flex items-center gap-2"><span className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed-variant grid place-items-center text-label-sm font-semibold" aria-hidden>{initials(r.name)}</span>{r.name}</span></td>
                <td className={tdCls}><input type="number" inputMode="decimal" aria-label={`Nilai ${r.name}`} className={cx(inputCls, 'h-9 w-20', bad(r.score) && 'ring-2 ring-error bg-error-container')} value={r.score} onChange={(ev) => upd(i, { score: ev.target.value })} />{bad(r.score) && <p className="text-label-sm text-error" role="alert">Nilai harus antara 0 dan {max}</p>}</td>
                <td className={tdCls}><input type="number" inputMode="decimal" aria-label={`Remedial ${r.name}`} placeholder="–" className={cx(inputCls, 'h-9 w-20', bad(r.remedial) && 'ring-2 ring-error bg-error-container')} value={r.remedial} onChange={(ev) => upd(i, { remedial: ev.target.value })} />{bad(r.remedial) && <p className="text-label-sm text-error" role="alert">Nilai harus antara 0 dan {max}</p>}</td>
                <td className={cx(tdCls, 'font-semibold', e !== null && e < kkm && 'text-error')}>{e ?? '–'}</td>
                {r.items.map((x, k) => <td key={k} className={tdCls}><input type="number" aria-label={`Butir ${k + 1} ${r.name}`} className={inputCls + ' h-9 w-16'} value={x} onChange={(ev) => setItem(i, k, ev.target.value)} /></td>)}</tr>); })}</tbody></TableWrap>)}</Async>
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-surface-container">
          <p className="text-body-md">Terisi {filled} dari {rows.length} · Tuntas: {tuntas} · Belum Tuntas: {filled - tuntas}</p>
          <Btn loading={saving} onClick={saveAll}>Simpan Semua</Btn></div>
        {invalid && <div className="mt-3"><Notice tone="red">Ada nilai di luar rentang. Perbaiki sel yang bertanda merah.</Notice></div>}
      </Card>
    </>
  );
}
