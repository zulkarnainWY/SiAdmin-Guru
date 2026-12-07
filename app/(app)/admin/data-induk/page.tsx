'use client';
import { useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { callGas } from '@/lib/gas';
import { useAssignments, useClasses, useGas, useGasMutation, useInvalidate, useMe, useSubjects, useToast, useYears } from '@/lib/hooks';
import { DAYS, downloadCsv, fmtDate, hhmm, parseCsv, roman, termLabel } from '@/lib/format';
import ScheduleGrid from '@/components/ScheduleGrid';
import { Async, Badge, Btn, Card, Confirm, Field, IconBtn, Modal, Notice, PageHead, Pager, Seg, Select, TableWrap, delText, inputCls, tdCls, thCls } from '@/components/ui';
import type { Paged, Rec, ScheduleRow, Year } from '@/lib/types';

function useSave(action: string, inv: string[], okMsg: string, close: () => void) {
  const m = useGasMutation(action); const invalidate = useInvalidate(); const toast = useToast(); const [err, setErr] = useState<string | null>(null);
  const run = async (p: Record<string, unknown>) => { setErr(null); try { await m.mutateAsync(p); invalidate(...inv); toast(okMsg); close(); } catch (e) { setErr((e as Error).message); } };
  return { run, err, setErr, pending: m.isPending };
}
const Foot = ({ onClose, onSave, busy }: { onClose: () => void; onSave: () => void; busy: boolean }) => <><Btn variant="soft" onClick={onClose}>Batal</Btn><Btn loading={busy} onClick={onSave}>Simpan</Btn></>;

function Tahun() {
  const years = useYears(); const toast = useToast(); const inv = useInvalidate();
  const [yf, setYf] = useState<Partial<Year> | null>(null); const [sf, setSf] = useState<Rec | null>(null); const [arch, setArch] = useState<Year | null>(null);
  const ys = useSave('year.save', ['year.list'], 'Tahun ajaran disimpan.', () => setYf(null)); const ss = useSave('semester.save', ['year.list'], 'Semester disimpan.', () => setSf(null));
  const act = useGasMutation('year.activate'); const sact = useGasMutation('semester.activate'); const ar = useGasMutation('year.archive');
  const doit = async (fn: () => Promise<unknown>, msg: string) => { try { await fn(); inv('year.list', 'auth.me'); toast(msg); } catch (e) { toast((e as Error).message, 'err'); } };
  return (
    <Card><div className="flex justify-between mb-4"><h2 className="text-headline-sm">Tahun Ajaran</h2><Btn onClick={() => setYf({})}><Plus className="w-4 h-4" />Tambah Tahun Ajaran</Btn></div>
      <Async q={years} isEmpty={(d) => d.items.length === 0} empty="Belum ada tahun ajaran.">{(d) => (
        <TableWrap><thead><tr className="bg-surface-container-low">{['Tahun Ajaran', 'Periode', 'Status', 'Semester', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{d.items.map((y) => (<tr key={y.id} className="border-t border-surface-container">
            <td className={tdCls + ' font-medium'}>{y.name}</td><td className={tdCls}>{fmtDate(y.startDate)} – {fmtDate(y.endDate)}</td>
            <td className={tdCls}><Badge tone={y.isActive ? 'green' : y.isArchived ? 'gray' : 'amber'}>{y.isActive ? 'Aktif' : y.isArchived ? 'Arsip' : 'Tidak aktif'}</Badge></td>
            <td className={tdCls}><div className="flex flex-wrap gap-1.5">{(y.semesters ?? []).map((s) => <button key={s.id} type="button" disabled={y.isArchived || s.isActive} onClick={() => doit(() => sact.mutateAsync({ id: s.id }), 'Semester diaktifkan.')} title={s.isActive ? 'Semester aktif' : 'Jadikan semester aktif'} className={`px-2.5 py-0.5 rounded-full text-label-md ${s.isActive ? 'bg-primary-fixed text-on-primary-fixed-variant' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}`}>{termLabel(s.term)}{s.isActive ? ' · Aktif' : ''}</button>)}
              {!y.isArchived && <button type="button" className="text-label-md text-primary-container underline" onClick={() => setSf({ yearId: y.id, term: 1, startDate: y.startDate, endDate: y.endDate })}>+ Semester</button>}</div></td>
            <td className={tdCls}><div className="flex flex-wrap gap-1.5">{!y.isArchived && <IconBtn label="Ubah" onClick={() => setYf(y)}><Pencil className="w-4 h-4" /></IconBtn>}
              {!y.isActive && !y.isArchived && <Btn small variant="soft" onClick={() => doit(() => act.mutateAsync({ id: y.id }), 'Tahun ajaran diaktifkan.')}>Jadikan Aktif</Btn>}
              {!y.isArchived && <Btn small variant="soft" onClick={() => setArch(y)}>Arsipkan</Btn>}</div></td></tr>))}</tbody></TableWrap>)}</Async>
      {yf && <Modal title={yf.id ? 'Ubah Tahun Ajaran' : 'Tambah Tahun Ajaran'} onClose={() => setYf(null)} footer={<Foot onClose={() => setYf(null)} busy={ys.pending} onSave={() => (!yf.name?.trim() || !yf.startDate || !yf.endDate ? ys.setErr('Semua kolom wajib diisi.') : yf.endDate < yf.startDate ? ys.setErr('Tanggal selesai tidak boleh sebelum tanggal mulai.') : ys.run({ id: yf.id, name: yf.name.trim(), startDate: yf.startDate, endDate: yf.endDate }))} />}>
        {ys.err && <Notice tone="red">{ys.err}</Notice>}<Field label="Nama (mis. 2026/2027)"><input className={inputCls} value={yf.name ?? ''} onChange={(e) => setYf({ ...yf, name: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Mulai"><input type="date" className={inputCls} value={yf.startDate ?? ''} onChange={(e) => setYf({ ...yf, startDate: e.target.value })} /></Field><Field label="Selesai"><input type="date" className={inputCls} value={yf.endDate ?? ''} onChange={(e) => setYf({ ...yf, endDate: e.target.value })} /></Field></div></Modal>}
      {sf && <Modal title="Tambah Semester" onClose={() => setSf(null)} footer={<Foot onClose={() => setSf(null)} busy={ss.pending} onSave={() => ss.run({ yearId: sf.yearId, term: Number(sf.term), startDate: sf.startDate, endDate: sf.endDate })} />}>
        {ss.err && <Notice tone="red">{ss.err}</Notice>}<Field label="Semester"><Select value={String(sf.term)} onChange={(v) => setSf({ ...sf, term: Number(v) })}><option value="1">Ganjil</option><option value="2">Genap</option></Select></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Mulai"><input type="date" className={inputCls} value={sf.startDate} onChange={(e) => setSf({ ...sf, startDate: e.target.value })} /></Field><Field label="Selesai"><input type="date" className={inputCls} value={sf.endDate} onChange={(e) => setSf({ ...sf, endDate: e.target.value })} /></Field></div></Modal>}
      {arch && <Confirm title="Arsipkan tahun ajaran" text={`Arsipkan ${arch.name}? Data tahun ini menjadi hanya-baca dan snapshot nilai serta kehadiran dibuat. Tindakan ini memerlukan verifikasi dua langkah.`} confirmLabel="Arsipkan" busy={ar.isPending} onClose={() => setArch(null)} onConfirm={async () => { await doit(() => ar.mutateAsync({ id: arch.id }), 'Tahun ajaran diarsipkan.'); setArch(null); }} />}
    </Card>
  );
}

function Kelas() {
  const me = useMe(); const years = useYears(); const [yid, setYid] = useState(me.activeYear?.id ?? ''); const q = useClasses(yid);
  const teachers = useGas<Paged<Rec>>('user.list', { role: 'guru', page: 1, pageSize: 50 }, { staleTime: 60_000 });
  const [f, setF] = useState<Rec | null>(null); const s = useSave('class.save', ['class.list'], 'Kelas disimpan.', () => setF(null));
  return (
    <Card><div className="flex flex-wrap justify-between gap-2 mb-4"><Select className="w-auto" aria-label="Tahun ajaran" value={yid} onChange={setYid}>{(years.data?.items ?? []).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select><Btn onClick={() => setF({ name: '', gradeLevel: 7, homeroomTeacherId: '' })}><Plus className="w-4 h-4" />Tambah Kelas</Btn></div>
      <Async q={q} isEmpty={(d) => d.items.length === 0} empty="Belum ada kelas pada tahun ajaran ini.">{(d) => (
        <TableWrap><thead><tr className="bg-surface-container-low">{['Kelas', 'Tingkat', 'Wali Kelas', 'Jumlah Siswa', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{d.items.map((c) => <tr key={c.id} className="border-t border-surface-container"><td className={tdCls + ' font-medium'}>{c.name}</td><td className={tdCls}>{roman(c.gradeLevel)}</td><td className={tdCls}>{c.homeroomTeacherName ?? '–'}</td><td className={tdCls}>{c.studentCount ?? 0}</td><td className={tdCls}><IconBtn label="Ubah" onClick={() => setF({ ...c, homeroomTeacherId: c.homeroomTeacherId ?? '' })}><Pencil className="w-4 h-4" /></IconBtn></td></tr>)}</tbody></TableWrap>)}</Async>
      {f && <Modal title={f.id ? 'Ubah Kelas' : 'Tambah Kelas'} onClose={() => setF(null)} footer={<Foot onClose={() => setF(null)} busy={s.pending} onSave={() => (f.name.trim() ? s.run({ id: f.id, yearId: yid, name: f.name.trim(), gradeLevel: Number(f.gradeLevel), homeroomTeacherId: f.homeroomTeacherId || undefined }) : s.setErr('Nama kelas wajib diisi.'))} />}>
        {s.err && <Notice tone="red">{s.err}</Notice>}<Field label="Nama kelas"><input className={inputCls} placeholder="VII-A" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Tingkat"><Select value={String(f.gradeLevel)} onChange={(v) => setF({ ...f, gradeLevel: Number(v) })}>{[7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g}>{roman(g)}</option>)}</Select></Field>
        <Field label="Wali kelas"><Select value={f.homeroomTeacherId} onChange={(v) => setF({ ...f, homeroomTeacherId: v })}><option value="">—</option>{(teachers.data?.items ?? []).map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</Select></Field></Modal>}
    </Card>
  );
}

function Mapel() {
  const q = useSubjects(); const [f, setF] = useState<Rec | null>(null); const s = useSave('subject.save', ['subject.list'], 'Mata pelajaran disimpan.', () => setF(null));
  return (
    <Card><div className="flex justify-end mb-4"><Btn onClick={() => setF({ code: '', name: '' })}><Plus className="w-4 h-4" />Tambah Mapel</Btn></div>
      <Async q={q} isEmpty={(d) => d.items.length === 0} empty="Belum ada mata pelajaran.">{(d) => (
        <TableWrap><thead><tr className="bg-surface-container-low">{['Kode', 'Nama Mapel', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{d.items.map((x) => <tr key={x.id} className="border-t border-surface-container"><td className={tdCls + ' font-semibold'}>{x.code}</td><td className={tdCls}>{x.name}</td><td className={tdCls}><IconBtn label="Ubah" onClick={() => setF(x)}><Pencil className="w-4 h-4" /></IconBtn></td></tr>)}</tbody></TableWrap>)}</Async>
      {f && <Modal title={f.id ? 'Ubah Mapel' : 'Tambah Mapel'} onClose={() => setF(null)} footer={<Foot onClose={() => setF(null)} busy={s.pending} onSave={() => (f.code.trim() && f.name.trim() ? s.run({ id: f.id, code: f.code.trim(), name: f.name.trim() }) : s.setErr('Kode dan nama wajib diisi.'))} />}>
        {s.err && <Notice tone="red">{s.err}</Notice>}<Field label="Kode"><input className={inputCls} maxLength={10} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></Field><Field label="Nama Mapel"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field></Modal>}
    </Card>
  );
}

function Siswa() {
  const me = useMe(); const classes = useClasses(me.activeYear?.id); const inv = useInvalidate(); const toast = useToast();
  const [q, setQ] = useState(''); const [cid, setCid] = useState(''); const [st, setSt] = useState(''); const [page, setPage] = useState(1);
  const list = useGas<Paged<Rec>>('student.list', { q: q || undefined, classId: cid || undefined, status: st || undefined, page, pageSize: 10 });
  const [f, setF] = useState<Rec | null>(null); const s = useSave('student.save', ['student.list'], 'Siswa disimpan.', () => setF(null));
  const [imp, setImp] = useState(false); const [rows, setRows] = useState<Rec[]>([]); const [ic, setIc] = useState(''); const [res, setRes] = useState<Rec | null>(null); const [busy, setBusy] = useState(false);
  const pick = async (file: File | null) => { if (!file) return; const [, ...b] = parseCsv(await file.text()); setRows(b.map((c) => ({ nisn: (c[0] ?? '').trim(), nis: (c[1] ?? '').trim() || undefined, fullName: (c[2] ?? '').trim(), gender: (c[3] ?? '').trim().toUpperCase().slice(0, 1) || undefined, birthDate: (c[4] ?? '').trim() || undefined, status: 'aktif' }))); setRes(null); };
  const go = async () => {
    setBusy(true); const tot = { inserted: 0, updated: 0, errors: [] as Rec[] };
    try { for (let i = 0; i < rows.length; i += 300) { const r = await callGas<Rec>('student.import', { rows: rows.slice(i, i + 300), classId: ic || undefined }); tot.inserted += r.inserted; tot.updated += r.updated; tot.errors.push(...(r.errors ?? [])); } setRes(tot); inv('student.list'); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(false); }
  };
  return (
    <Card>
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]"><Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" aria-hidden /><input className={inputCls + ' pl-10'} placeholder="Cari nama atau NISN..." aria-label="Cari siswa" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        <Select className="w-auto" aria-label="Kelas" value={cid} onChange={(v) => { setCid(v); setPage(1); }}><option value="">Kelas</option>{(classes.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
        <Select className="w-auto" aria-label="Status" value={st} onChange={(v) => { setSt(v); setPage(1); }}><option value="">Status</option><option value="aktif">Aktif</option><option value="lulus">Lulus</option><option value="pindah">Pindah</option><option value="nonaktif">Nonaktif</option></Select>
        <Btn variant="soft" onClick={() => downloadCsv('templat-siswa.csv', [['nisn', 'nis', 'nama', 'jk (L/P)', 'tanggal_lahir (YYYY-MM-DD)'], ['0051234567', '1234', 'Contoh Siswa', 'L', '2012-05-17']])}><Download className="w-4 h-4" />Unduh Templat</Btn>
        <Btn variant="soft" onClick={() => { setImp(true); setRows([]); setRes(null); }}><Upload className="w-4 h-4" />Impor CSV/Excel</Btn><Btn onClick={() => setF({ nisn: '', fullName: '', gender: 'L', status: 'aktif', birthDate: '' })}><Plus className="w-4 h-4" />Tambah Siswa</Btn></div>
      <Async q={list} isEmpty={(d) => d.items.length === 0} empty="Belum ada siswa yang cocok.">{(d) => <>
        <TableWrap><thead><tr className="bg-surface-container-low">{['NISN', 'Nama', 'L/P', 'Kelas', 'Status', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{d.items.map((x) => <tr key={x.id} className="border-t border-surface-container"><td className={tdCls}>{x.nisn}</td><td className={tdCls + ' font-medium'}>{x.fullName}</td><td className={tdCls}>{x.gender}</td><td className={tdCls}>{x.className ?? '–'}</td><td className={tdCls}><Badge tone={x.status === 'aktif' ? 'green' : 'gray'}>{x.status}</Badge></td><td className={tdCls}><IconBtn label="Ubah" onClick={() => setF({ ...x, birthDate: x.birthDate ?? '' })}><Pencil className="w-4 h-4" /></IconBtn></td></tr>)}</tbody></TableWrap>
        <Pager page={page} pageSize={10} total={d.total} onPage={setPage} unit="siswa" /></>}</Async>
      {f && <Modal title={f.id ? 'Ubah Siswa' : 'Tambah Siswa'} onClose={() => setF(null)} footer={<Foot onClose={() => setF(null)} busy={s.pending} onSave={() => (f.nisn.trim() && f.fullName.trim() ? s.run({ id: f.id, nisn: f.nisn.trim(), nis: f.nis || undefined, fullName: f.fullName.trim(), gender: f.gender, birthDate: f.birthDate || undefined, status: f.status }) : s.setErr('NISN dan nama wajib diisi.'))} />}>
        {s.err && <Notice tone="red">{s.err}</Notice>}<div className="grid grid-cols-2 gap-3"><Field label="NISN"><input className={inputCls} value={f.nisn} onChange={(e) => setF({ ...f, nisn: e.target.value })} /></Field><Field label="NIS"><input className={inputCls} value={f.nis ?? ''} onChange={(e) => setF({ ...f, nis: e.target.value })} /></Field></div>
        <Field label="Nama Lengkap"><input className={inputCls} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
        <div className="grid grid-cols-3 gap-3"><Field label="L/P"><Select value={f.gender ?? 'L'} onChange={(v) => setF({ ...f, gender: v })}><option value="L">L</option><option value="P">P</option></Select></Field><Field label="Tanggal lahir"><input type="date" className={inputCls} value={f.birthDate} onChange={(e) => setF({ ...f, birthDate: e.target.value })} /></Field>
          <Field label="Status"><Select value={f.status} onChange={(v) => setF({ ...f, status: v })}><option value="aktif">Aktif</option><option value="lulus">Lulus</option><option value="pindah">Pindah</option><option value="nonaktif">Nonaktif</option></Select></Field></div></Modal>}
      {imp && <Modal wide title="Impor Siswa" sub="Kolom: nisn, nis, nama, jk, tanggal_lahir. Maksimal 300 baris per permintaan (dipecah otomatis)." onClose={() => setImp(false)} footer={<><Btn variant="soft" onClick={() => setImp(false)}>Tutup</Btn><Btn loading={busy} disabled={!rows.length || !!res} onClick={go}>Impor {rows.length} Siswa</Btn></>}>
        <Field label="Tempatkan ke kelas (opsional)"><Select value={ic} onChange={setIc}><option value="">—</option>{(classes.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <label className="flex items-center gap-2 border-2 border-dashed border-outline-variant rounded-2xl p-4 cursor-pointer"><Upload className="w-5 h-5" aria-hidden />Pilih berkas CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => pick(e.target.files?.[0] ?? null)} /></label>
        {rows.length > 0 && !res && <p className="text-body-md">{rows.length} baris siap diimpor.</p>}
        {res && <><Notice tone={res.errors.length ? 'amber' : 'green'}>Berhasil: {res.inserted + res.updated} · Gagal: {res.errors.length}</Notice>{res.errors.length > 0 && <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}>Baris</th><th className={thCls}>Alasan</th></tr></thead><tbody>{res.errors.map((e: Rec, i: number) => <tr key={i} className="border-t border-surface-container"><td className={tdCls}>{e.row ?? e.index}</td><td className={tdCls}>{e.message ?? e.reason}</td></tr>)}</tbody></TableWrap>}</>}</Modal>}
    </Card>
  );
}

function Penugasan() {
  const me = useMe(); const classes = useClasses(me.activeYear?.id); const subjects = useSubjects(); const toast = useToast(); const inv = useInvalidate();
  const teachers = useGas<Paged<Rec>>('user.list', { role: 'guru', page: 1, pageSize: 50 }, { staleTime: 60_000 });
  const [tf, setTf] = useState(''); const [sf, setSf] = useState(''); const [cf, setCf] = useState(''); const [q, setQ] = useState('');
  const list = useAssignments({ teacherId: tf || undefined, classId: cf || undefined });
  const rows = (list.data?.items ?? []).filter((a) => (!sf || a.subjectId === sf) && (!q || `${a.teacherName} ${a.subjectName} ${a.className}`.toLowerCase().includes(q.toLowerCase())));
  const [f, setF] = useState<Rec | null>(null); const s = useSave('assignment.save', ['assignment.list'], 'Penugasan disimpan.', () => setF(null));
  const [del, setDel] = useState<Rec | null>(null); const rm = useGasMutation('assignment.delete');
  return (
    <Card>
      <div className="flex flex-wrap gap-2 mb-4"><input className={inputCls + ' max-w-[220px]'} placeholder="Cari..." aria-label="Cari penugasan" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select className="w-auto" aria-label="Guru" value={tf} onChange={setTf}><option value="">Guru</option>{(teachers.data?.items ?? []).map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</Select>
        <Select className="w-auto" aria-label="Mapel" value={sf} onChange={setSf}><option value="">Mapel</option>{(subjects.data?.items ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
        <Select className="w-auto" aria-label="Kelas" value={cf} onChange={setCf}><option value="">Kelas</option>{(classes.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
        <Btn className="ml-auto" onClick={() => setF({ teacherId: teachers.data?.items[0]?.id ?? '', subjectId: subjects.data?.items[0]?.id ?? '', classId: classes.data?.items[0]?.id ?? '', hoursPerWeek: 2 })}><Plus className="w-4 h-4" />Tambah Penugasan</Btn></div>
      <Async q={list} isEmpty={() => false}>{() => rows.length === 0 ? <p className="py-8 text-center text-on-surface-variant">Belum ada penugasan yang cocok.</p> : (
        <TableWrap><thead><tr className="bg-surface-container-low">{['Guru', 'Mapel', 'Kelas', 'Jam/Minggu', 'Data Terkait', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((a) => <tr key={a.id} className="border-t border-surface-container"><td className={tdCls}>{a.teacherName}</td><td className={tdCls}>{a.subjectName}</td><td className={tdCls}>{a.className}</td><td className={tdCls}>{a.hoursPerWeek}</td><td className={tdCls}>{a.hasData ? <Badge tone="amber">Ada data</Badge> : '–'}</td>
            <td className={tdCls}><div className="flex gap-1"><IconBtn label="Ubah Jam/Minggu" onClick={() => setF({ ...a })}><Pencil className="w-4 h-4" /></IconBtn><IconBtn label="Hapus" onClick={() => setDel(a)}><Trash2 className="w-4 h-4" /></IconBtn></div></td></tr>)}</tbody></TableWrap>)}</Async>
      {f && <Modal title={f.id ? 'Ubah Penugasan' : 'Tambah Penugasan'} onClose={() => setF(null)} footer={<Foot onClose={() => setF(null)} busy={s.pending} onSave={() => s.run({ id: f.id, yearId: me.activeYear?.id, teacherId: f.teacherId, subjectId: f.subjectId, classId: f.classId, hoursPerWeek: Number(f.hoursPerWeek) })} />}>
        {s.err && <Notice tone="red">{s.err}</Notice>}
        <Field label="Guru"><Select value={f.teacherId} disabled={!!f.id} onChange={(v) => setF({ ...f, teacherId: v })}>{(teachers.data?.items ?? []).map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</Select></Field>
        <Field label="Mapel"><Select value={f.subjectId} disabled={!!f.id} onChange={(v) => setF({ ...f, subjectId: v })}>{(subjects.data?.items ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
        <Field label="Kelas"><Select value={f.classId} disabled={!!f.id} onChange={(v) => setF({ ...f, classId: v })}>{(classes.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Jam/Minggu"><input type="number" min={1} max={20} className={inputCls + ' w-28'} value={f.hoursPerWeek} onChange={(e) => setF({ ...f, hoursPerWeek: e.target.value })} /></Field></Modal>}
      {del && <Confirm title="Hapus penugasan" text={delText(`penugasan ${del.subjectName} ${del.className}`)} busy={rm.isPending} onClose={() => setDel(null)} onConfirm={async () => { try { await rm.mutateAsync({ id: del.id }); inv('assignment.list'); toast('Penugasan dihapus.'); } catch (e) { toast((e as Error).message, 'err'); } setDel(null); }} />}
    </Card>
  );
}

function Jadwal() {
  const me = useMe(); const classes = useClasses(me.activeYear?.id); const toast = useToast(); const inv = useInvalidate();
  const [cid, setCid] = useState(''); const c = cid || classes.data?.items[0]?.id || '';
  const list = useGas<{ items: ScheduleRow[] }>('schedule.list', { classId: c }, { enabled: !!c }); const as = useAssignments({ classId: c });
  const [f, setF] = useState({ assignmentId: '', dayOfWeek: '1', startTime: '07:00', endTime: '07:40', room: '' }); const [err, setErr] = useState<string | null>(null);
  const save = useGasMutation('schedule.save'); const rm = useGasMutation('schedule.delete'); const [del, setDel] = useState<ScheduleRow | null>(null);
  const submit = async () => {
    setErr(null); const aid = f.assignmentId || as.data?.items[0]?.id; if (!aid) return setErr('Pilih penugasan.'); if (f.endTime <= f.startTime) return setErr('Jam selesai harus setelah jam mulai.');
    try { await save.mutateAsync({ assignmentId: aid, dayOfWeek: Number(f.dayOfWeek), startTime: f.startTime, endTime: f.endTime, room: f.room || undefined }); inv('schedule.list'); toast(`Jadwal berhasil ditambahkan ke kelas ${classes.data?.items.find((x) => x.id === c)?.name ?? ''}.`); } catch (e) { setErr((e as Error).message); }
  };
  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-5">
      <Card><div className="mb-4"><Select className="w-auto" aria-label="Kelas" value={c} onChange={setCid}>{(classes.data?.items ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></div>
        <Async q={list} isEmpty={(d) => d.items.length === 0} empty="Belum ada jadwal untuk kelas ini.">{(d) => <>
          <ScheduleGrid items={d.items} showTeacher />
          <ul className="mt-4 space-y-1">{d.items.map((s) => <li key={s.id} className="flex items-center justify-between text-body-sm bg-surface-container-low rounded-lg px-3 py-1.5"><span>{DAYS[s.dayOfWeek - 1]} {hhmm(s.startTime)}–{hhmm(s.endTime)} · {s.subjectName} · {s.teacherName}</span><IconBtn label="Hapus slot" onClick={() => setDel(s)}><Trash2 className="w-4 h-4" /></IconBtn></li>)}</ul></>}</Async></Card>
      <Card className="h-fit space-y-3"><h2 className="text-headline-sm">Tambah Jadwal</h2>{err && <Notice tone="red">{err}</Notice>}
        <Field label="Penugasan"><Select value={f.assignmentId || as.data?.items[0]?.id || ''} onChange={(v) => setF({ ...f, assignmentId: v })}>{(as.data?.items ?? []).map((a) => <option key={a.id} value={a.id}>{a.subjectName} · {a.teacherName}</option>)}</Select></Field>
        <Field label="Hari"><Select value={f.dayOfWeek} onChange={(v) => setF({ ...f, dayOfWeek: v })}>{DAYS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</Select></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Jam mulai"><input type="time" className={inputCls} value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} /></Field><Field label="Jam selesai"><input type="time" className={inputCls} value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} /></Field></div>
        <Field label="Ruang"><input className={inputCls} maxLength={30} value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} /></Field>
        <Btn className="w-full" loading={save.isPending} onClick={submit}>Simpan Jadwal</Btn></Card>
      {del && <Confirm title="Hapus slot jadwal" text={delText('slot jadwal ini')} busy={rm.isPending} onClose={() => setDel(null)} onConfirm={async () => { try { await rm.mutateAsync({ id: del.id }); inv('schedule.list'); toast('Slot dihapus.'); } catch (e) { toast((e as Error).message, 'err'); } setDel(null); }} />}
    </div>
  );
}

export default function DataInduk() {
  const [tab, setTab] = useState<'tahun' | 'kelas' | 'mapel' | 'siswa' | 'tugas' | 'jadwal'>('tahun');
  return (
    <>
      <PageHead title="Data Induk" right={<Seg value={tab} onChange={setTab} options={[{ v: 'tahun', l: 'Tahun Ajaran' }, { v: 'kelas', l: 'Kelas' }, { v: 'mapel', l: 'Mapel' }, { v: 'siswa', l: 'Siswa' }, { v: 'tugas', l: 'Penugasan' }, { v: 'jadwal', l: 'Jadwal' }]} />} />
      {tab === 'tahun' && <Tahun />}{tab === 'kelas' && <Kelas />}{tab === 'mapel' && <Mapel />}{tab === 'siswa' && <Siswa />}{tab === 'tugas' && <Penugasan />}{tab === 'jadwal' && <Jadwal />}
    </>
  );
}
