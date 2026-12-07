'use client';
import { useEffect, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { useAssignments, useClasses, useGas, useGasMutation, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { fmtDate, initials, todayYmd } from '@/lib/format';
import { Async, Badge, Btn, Card, CardHead, Confirm, delText, Empty, Field, FilterChips, IconBtn, Notice, PageHead, Select, cx, inputCls, textareaCls } from '@/components/ui';
import type { Paged, Rec } from '@/lib/types';

const CAT: Record<string, [string, 'green' | 'amber' | 'red']> = { positif: ['Positif', 'green'], pembinaan: ['Pembinaan', 'amber'], kejadian_khusus: ['Kejadian Khusus', 'red'] };
export default function CatatanSikap() {
  const me = useMe(); const k = kindOf(me); const toast = useToast(); const inv = useInvalidate();
  const writer = k === 'guru' || k === 'wk';
  const mine = useAssignments(writer ? { teacherId: me.profile.id } : {}); const classes = useClasses(me.activeYear?.id);
  const classOpts = writer && mine.data ? Array.from(new Map(mine.data.items.map((a) => [a.classId, { id: a.classId, name: a.className ?? '' }])).values()) : (classes.data?.items ?? []);
  const [classId, setClassId] = useState(''); const cid = classId || (k === 'wk' && me.homeroomClassId) || classOpts[0]?.id || '';
  const [sid, setSid] = useState(''); const [search, setSearch] = useState(''); const [cat, setCat] = useState('all'); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const studs = useGas<Paged<Rec>>('student.list', { classId: cid, page: 1, pageSize: 50 }, { enabled: !!cid });
  const all = useGas<Paged<Rec>>('behavior.list', { classId: cid, page: 1, pageSize: 50 }, { enabled: !!cid });
  const countOf = (id: string) => (all.data?.items ?? []).filter((n) => n.studentId === id).length;
  useEffect(() => { if (!sid && studs.data?.items[0]) setSid(studs.data.items[0].id); }, [studs.data, sid]);
  useEffect(() => setSid(''), [cid]);
  const notes = useGas<Paged<Rec>>('behavior.list', { studentId: sid, category: cat === 'all' ? undefined : cat, from: from || undefined, to: to || undefined, page: 1, pageSize: 50 }, { enabled: !!sid });
  const blank = { id: '', date: todayYmd(), category: 'positif', title: '', description: '', followUp: '' };
  const [f, setF] = useState(blank); const [err, setErr] = useState<string | null>(null); const [del, setDel] = useState<Rec | null>(null);
  const save = useGasMutation('behavior.save'); const rm = useGasMutation('behavior.delete');
  const stu = studs.data?.items.find((s) => s.id === sid);
  const submit = async () => {
    setErr(null);
    if (!f.title.trim() || !f.description.trim()) return setErr('Judul dan deskripsi wajib diisi.');
    try { await save.mutateAsync({ id: f.id || undefined, studentId: sid, date: f.date, category: f.category, title: f.title.trim(), description: f.description.trim(), followUp: f.followUp.trim() || undefined }); inv('behavior.list'); setF(blank); toast('Catatan disimpan.'); }
    catch (e) { setErr((e as Error).message); }
  };
  const list = (studs.data?.items ?? []).filter((s) => !search || s.fullName.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <PageHead title="Catatan Sikap" badge={<Badge tone="red">Sensitif</Badge>} right={<Select className="w-auto" aria-label="Kelas" value={cid} onChange={setClassId}>{classOpts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>} />
      <div className="grid lg:grid-cols-[280px_1fr] gap-5">
        <Card className="h-fit"><div className="relative mb-3"><Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" aria-hidden /><input className={inputCls + ' pl-10'} placeholder="Cari siswa..." aria-label="Cari siswa" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <Async q={studs} isEmpty={(d) => d.items.length === 0} empty="Belum ada siswa pada kelas ini.">{() => (
            <ul className="space-y-1 max-h-[60vh] overflow-y-auto">{list.map((s) => (
              <li key={s.id}><button type="button" onClick={() => setSid(s.id)} aria-pressed={sid === s.id} className={cx('w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left', sid === s.id ? 'bg-primary-fixed' : 'hover:bg-surface-container-low')}>
                <span className="w-8 h-8 rounded-full bg-surface-container grid place-items-center text-label-sm font-semibold" aria-hidden>{initials(s.fullName)}</span><span className="flex-1 text-label-lg truncate">{s.fullName}</span><span className="text-label-md text-on-surface-variant">{countOf(s.id)}</span></button></li>))}</ul>)}</Async></Card>
        <div className="space-y-5">
          {stu && (<Card><CardHead title={`${stu.fullName} · ${classOpts.find((c) => c.id === cid)?.name ?? ''}`} sub="Riwayat catatan perilaku dan tindak lanjut" right={<Badge>{notes.data?.total ?? 0} Catatan</Badge>} />
            <div className="flex flex-wrap gap-3 items-center mb-4">
              <FilterChips value={cat} onChange={setCat} options={[{ v: 'all', l: 'Semua' }, { v: 'positif', l: 'Positif' }, { v: 'pembinaan', l: 'Pembinaan' }, { v: 'kejadian_khusus', l: 'Kejadian Khusus' }]} />
              <input type="date" aria-label="Dari" className={inputCls + ' w-auto h-9'} value={from} onChange={(e) => setFrom(e.target.value)} /><input type="date" aria-label="Sampai" className={inputCls + ' w-auto h-9'} value={to} onChange={(e) => setTo(e.target.value)} />
              <Btn small variant="soft" onClick={() => { setFrom(''); setTo(''); setCat('all'); }}>Reset</Btn></div>
            <Async q={notes} isEmpty={(d) => d.items.length === 0} empty="Belum ada catatan sikap untuk siswa ini.">{(d) => (
              <ul className="space-y-3">{d.items.map((n) => { const [l, tone] = CAT[n.category] ?? [n.category, 'gray' as never];
                return (<li key={n.id} className="bg-surface-container-low rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2"><span className="text-body-sm text-on-surface-variant">{fmtDate(n.date)}</span><Badge tone={tone}>{l}</Badge></div>
                  <h3 className="text-label-lg font-semibold mt-1">{n.title}</h3><p className="text-body-md">{n.description}</p>
                  {n.followUp && <p className="text-body-sm text-on-surface-variant mt-1">Tindak lanjut: {n.followUp}</p>}
                  <div className="flex items-center justify-between mt-2"><span className="text-body-sm text-on-surface-variant">Dicatat oleh {n.authorName}</span>
                    {n.authorId === me.profile.id && <div className="flex gap-1"><IconBtn label="Ubah" onClick={() => setF({ id: n.id, date: n.date, category: n.category, title: n.title, description: n.description, followUp: n.followUp ?? '' })}><Pencil className="w-4 h-4" /></IconBtn><IconBtn label="Hapus" onClick={() => setDel(n)}><Trash2 className="w-4 h-4" /></IconBtn></div>}</div></li>); })}</ul>)}</Async></Card>)}
          {writer && sid && (
            <Card className="space-y-4"><h2 className="text-headline-sm">{f.id ? 'Ubah Catatan' : 'Tambah Catatan'}</h2>{err && <Notice tone="red">{err}</Notice>}
              <div className="grid sm:grid-cols-2 gap-3"><Field label="Tanggal"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
                <Field label="Kategori"><Select value={f.category} onChange={(v) => setF({ ...f, category: v })}>{Object.entries(CAT).map(([v, [l]]) => <option key={v} value={v}>{l}</option>)}</Select></Field></div>
              <Field label="Judul"><input className={inputCls} maxLength={200} placeholder="Masukkan judul catatan sikap..." value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
              <Field label="Deskripsi"><textarea className={textareaCls} maxLength={2000} placeholder="Tuliskan kronologi atau observasi perilaku siswa..." value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
              <Field label="Tindak Lanjut"><input className={inputCls} maxLength={500} placeholder="Tuliskan langkah tindak lanjut yang diberikan..." value={f.followUp} onChange={(e) => setF({ ...f, followUp: e.target.value })} /></Field>
              <div className="flex gap-2"><Btn loading={save.isPending} onClick={submit}>Simpan Catatan</Btn>{f.id && <Btn variant="soft" onClick={() => setF(blank)}>Batal</Btn>}</div></Card>)}
          {!stu && !studs.isLoading && <Empty>Pilih siswa untuk melihat catatan.</Empty>}
        </div>
      </div>
      {del && <Confirm title="Hapus catatan" text={delText(del.title)} busy={rm.isPending} onClose={() => setDel(null)} onConfirm={async () => { try { await rm.mutateAsync({ id: del.id }); inv('behavior.list'); setDel(null); toast('Catatan dihapus.'); } catch (e) { toast((e as Error).message, 'err'); setDel(null); } }} />}
    </>
  );
}
