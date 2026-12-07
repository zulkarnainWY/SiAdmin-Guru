'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAllObjectives, useAssignments, useGasMutation, useInvalidate, useMe, useSubjects, useToast } from '@/lib/hooks';
import { rowCache } from '@/lib/credStore';
import { COG, QTYPE } from '@/lib/consts';
import { roman } from '@/lib/format';
import { Btn, Card, Field, Notice, Select, cx, inputCls, textareaCls } from '@/components/ui';
import type { Rec } from '@/lib/types';

const KEYS = ['A', 'B', 'C', 'D'];
export default function Editor() {
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const me = useMe(); const toast = useToast(); const inv = useInvalidate();
  const isNew = id === 'baru'; const cached = isNew ? null : (rowCache.get(`q:${id}`) as Rec | undefined);
  const subjects = useSubjects(); const as = useAssignments({ teacherId: me.profile.id }); const objs = useAllObjectives(as.data?.items);
  const [type, setType] = useState<string>(cached?.type ?? 'pg'); const [stem, setStem] = useState<string>(cached?.stem ?? '');
  const [opts, setOpts] = useState<string[]>(KEYS.map((k, i) => cached?.options?.[i]?.text ?? cached?.options?.[i] ?? ''));
  const [key, setKey] = useState<string>(cached?.answerKey ?? '');
  const [w, setW] = useState<number>(cached?.scoreWeight ?? 2); const [diff, setDiff] = useState<string>(cached?.difficulty ?? 'mudah'); const [cog, setCog] = useState<string>(cached?.cognitiveLevel ?? 'C1');
  const [subjectId, setSubjectId] = useState<string>(cached?.subjectId ?? ''); const [grade, setGrade] = useState<string>(String(cached?.gradeLevel ?? '7')); const [obj, setObj] = useState<string>(cached?.objectiveId ?? '');
  const [shared, setShared] = useState<boolean>(!!cached?.isShared); const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (!subjectId && subjects.data?.items[0]) setSubjectId(subjects.data.items[0].id); }, [subjects.data, subjectId]);
  const save = useGasMutation('question.save');
  const changeType = (t: string) => { setType(t); setKey(''); };
  const submit = async () => {
    setErr(null);
    if (!stem.trim()) return setErr('Teks soal wajib diisi.');
    if (type === 'pg' && (opts.some((o) => !o.trim()) || !key)) return setErr('Isi semua pilihan jawaban dan pilih satu kunci jawaban.');
    if (type !== 'pg' && !key.trim()) return setErr('Kunci jawaban wajib diisi.');
    try {
      await save.mutateAsync({ id: isNew ? undefined : id, subjectId, gradeLevel: Number(grade), type, stem: stem.trim(), options: type === 'pg' ? opts.map((t, i) => ({ key: KEYS[i], text: t.trim() })) : undefined, answerKey: key.trim(), scoreWeight: Number(w), difficulty: diff, cognitiveLevel: cog, objectiveId: obj || undefined, isShared: shared });
      inv('question.list'); toast('Soal berhasil disimpan ke Bank Soal.'); router.push('/bank-soal');
    } catch (e) { setErr((e as Error).message); }
  };
  if (!isNew && !cached) return <Notice tone="amber">Data tidak ditemukan atau sudah dihapus. <Link href="/bank-soal" className="underline">Kembali ke Bank Soal</Link></Notice>;
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-body-sm text-on-surface-variant mb-2"><Link href="/bank-soal" className="hover:underline">Bank Soal</Link> › {isNew ? 'Tambah Soal' : 'Ubah Soal'}</nav>
      <h1 className="text-headline-lg-mobile md:text-headline-lg mb-5">Editor Soal</h1>
      {err && <div className="mb-4"><Notice tone="red">{err}</Notice></div>}
      <div className="grid lg:grid-cols-[1fr_340px] gap-5">
        <Card className="space-y-4">
          <div role="tablist" aria-label="Tipe soal" className="inline-flex flex-wrap gap-1 bg-surface-container-low p-1 rounded-full">
            {Object.entries(QTYPE).map(([v, l]) => <button key={v} type="button" role="tab" aria-selected={type === v} disabled={!isNew && type !== v} onClick={() => changeType(v)} className={cx('px-4 py-1.5 rounded-full text-label-lg', type === v ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm' : 'text-on-surface-variant')}>{l}</button>)}</div>
          <Field label="Teks Soal" htmlFor="s"><textarea id="s" className={textareaCls + ' min-h-[140px]'} maxLength={4000} placeholder="Tuliskan pertanyaan di sini..." value={stem} onChange={(e) => setStem(e.target.value)} /></Field>
          {type === 'pg' && (<div className="space-y-3"><div><h2 className="text-label-lg">Pilihan Jawaban</h2><p className="text-body-sm text-on-surface-variant">Pilih satu sebagai kunci jawaban</p></div>
            {KEYS.map((k, i) => (<div key={k} className="flex items-center gap-3"><span className="w-8 h-8 rounded-full bg-surface-container grid place-items-center text-label-lg font-semibold">{k}</span>
              <input className={inputCls} aria-label={`Pilihan ${k}`} maxLength={500} placeholder={`Masukkan pilihan ${k}...`} value={opts[i]} onChange={(e) => setOpts((o) => o.map((x, j) => (j === i ? e.target.value : x)))} />
              <label className="flex items-center gap-1.5 text-body-sm whitespace-nowrap"><input type="radio" name="key" className="accent-[#166534]" checked={key === k} onChange={() => setKey(k)} />Kunci Jawaban</label></div>))}</div>)}
          {type === 'benar_salah' && <Field label="Kunci Jawaban"><div className="flex gap-4">{['benar', 'salah'].map((v) => <label key={v} className="flex items-center gap-2"><input type="radio" name="bs" className="accent-[#166534]" checked={key === v} onChange={() => setKey(v)} />{v === 'benar' ? 'Benar' : 'Salah'}</label>)}</div></Field>}
          {type === 'isian' && <Field label="Kunci Jawaban"><input className={inputCls} maxLength={500} value={key} onChange={(e) => setKey(e.target.value)} /></Field>}
          {type === 'uraian' && <Field label="Pedoman Jawaban"><textarea className={textareaCls} maxLength={4000} value={key} onChange={(e) => setKey(e.target.value)} /></Field>}
        </Card>
        <Card className="h-fit space-y-4"><h2 className="text-headline-sm">Pengaturan Soal</h2>
          <Field label="Bobot"><input type="number" min={0} step="0.5" className={inputCls} value={w} onChange={(e) => setW(Number(e.target.value))} /></Field>
          <Field label="Tingkat Kesulitan"><Select value={diff} onChange={setDiff}><option value="mudah">Mudah</option><option value="sedang">Sedang</option><option value="sukar">Sukar</option></Select></Field>
          <Field label="Level Kognitif"><Select value={cog} onChange={setCog}>{COG.map((c) => <option key={c} value={c.slice(0, 2)}>{c}</option>)}</Select></Field>
          <Field label="Mapel"><Select value={subjectId} onChange={setSubjectId}>{(subjects.data?.items ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
          <Field label="Tingkat"><Select value={grade} onChange={setGrade}>{[7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g}>Kelas {roman(g)}</option>)}</Select></Field>
          <Field label="Tujuan Pembelajaran"><Select value={obj} onChange={setObj}><option value="">—</option>{(objs.data ?? []).filter((o) => !subjectId || o.subjectId === subjectId).map((o) => <option key={o.id} value={o.id}>{o.code}{o.className ? ` (${o.className})` : ''}</option>)}</Select></Field>
          <label className="flex items-center gap-2 text-label-lg"><input type="checkbox" className="accent-[#166534]" checked={shared} onChange={(e) => setShared(e.target.checked)} />Bagikan ke guru lain</label>
        </Card>
      </div>
      <div className="flex justify-end gap-2 mt-5"><Btn variant="soft" onClick={() => router.push('/bank-soal')}>Batal</Btn><Btn loading={save.isPending} onClick={submit}>Simpan Soal</Btn></div>
    </>
  );
}
