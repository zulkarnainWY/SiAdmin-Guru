'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, KeyRound, Pencil, Plus, Printer, Search, Upload, Download, UserX, UserCheck } from 'lucide-react';
import { callGas } from '@/lib/gas';
import { credStore } from '@/lib/credStore';
import { USERNAME_RE } from '@/lib/auth';
import { useClasses, useGas, useGasMutation, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { ROLE_LABEL, downloadCsv, parseCsv } from '@/lib/format';
import { Async, Badge, Btn, Card, Confirm, Field, IconBtn, Modal, Notice, PageHead, Pager, Select, TableWrap, cx, inputCls, tdCls, thCls } from '@/components/ui';
import type { Paged, Rec } from '@/lib/types';

const ROLES: [string, string][] = [['admin', 'Admin'], ['kepala_sekolah', 'Kepala Sekolah'], ['guru', 'Guru'], ['siswa', 'Siswa']];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function TempPass({ title, cred, onClose, onPrint }: { title: string; cred: { name: string; username: string; tempPassword: string }; onClose: () => void; onPrint: () => void }) {
  const toast = useToast();
  return (
    <Modal title={title} onClose={onClose} footer={<><Btn variant="soft" onClick={onPrint}><Printer className="w-4 h-4" />Cetak Kartu Akun</Btn><Btn onClick={onClose}>Selesai</Btn></>}>
      <dl className="bg-surface-container-low rounded-2xl p-4 space-y-2 text-body-md"><div className="flex justify-between"><dt className="text-on-surface-variant">Nama</dt><dd>{cred.name}</dd></div><div className="flex justify-between"><dt className="text-on-surface-variant">Username</dt><dd>{cred.username}</dd></div>
        <div className="flex justify-between items-center"><dt className="text-on-surface-variant">Kata sandi sementara</dt><dd className="font-mono text-title-md flex items-center gap-2">{cred.tempPassword}<IconBtn label="Salin" onClick={() => navigator.clipboard.writeText(cred.tempPassword).then(() => toast('Kata sandi disalin.'))}><Copy className="w-4 h-4" /></IconBtn></dd></div></dl>
      <Notice tone="amber">Kata sandi ini hanya ditampilkan sekali. Catat atau cetak sekarang.</Notice>
    </Modal>
  );
}

function UserForm({ edit, onClose, onCreated }: { edit: Rec | null; onClose: () => void; onCreated: (c: { name: string; username: string; tempPassword: string }) => void }) {
  const toast = useToast(); const inv = useInvalidate();
  const [f, setF] = useState({ fullName: edit?.fullName ?? '', username: edit?.username ?? '', role: edit?.role ?? 'guru', nip: edit?.nip ?? '', studentId: '' });
  const [sq, setSq] = useState(''); const [err, setErr] = useState<string | null>(null);
  const studs = useGas<Paged<Rec>>('student.list', { q: sq, page: 1, pageSize: 10 }, { enabled: !edit && f.role === 'siswa' && sq.length >= 2 });
  const create = useGasMutation<Rec>('admin.user.create'); const update = useGasMutation('user.update'); const rename = useGasMutation('admin.user.rename');
  const submit = async () => {
    setErr(null);
    if (!f.fullName.trim()) return setErr('Nama lengkap wajib diisi.');
    const u = f.username.trim().toLowerCase();
    if (!edit && !USERNAME_RE.test(u)) return setErr('Username hanya huruf dan angka, 4–30 karakter.');
    if (!edit && f.role === 'siswa' && !f.studentId) return setErr('Pilih data siswa untuk akun ini.');
    try {
      if (edit) {
        await update.mutateAsync({ userId: edit.id, fullName: f.fullName.trim(), nip: f.nip || undefined, role: f.role });
        if (u !== edit.username) { if (!USERNAME_RE.test(u)) return setErr('Username hanya huruf dan angka, 4–30 karakter.'); await rename.mutateAsync({ userId: edit.id, username: u }); }
        inv('user.list'); toast('Perubahan disimpan.'); onClose();
      } else {
        const r = await create.mutateAsync({ username: u, fullName: f.fullName.trim(), role: f.role, nip: f.nip || undefined, studentId: f.studentId || undefined });
        inv('user.list'); onCreated({ name: f.fullName.trim(), username: r.username, tempPassword: r.tempPassword });
      }
    } catch (e) { setErr((e as Error).message); }
  };
  return (
    <Modal title={edit ? 'Ubah Pengguna' : 'Buat Akun Baru'} onClose={onClose} footer={<><Btn variant="soft" onClick={onClose}>Batal</Btn><Btn loading={create.isPending || update.isPending || rename.isPending} onClick={submit}>{edit ? 'Simpan' : 'Buat Akun'}</Btn></>}>
      {err && <Notice tone="red">{err}</Notice>}
      <Field label="Nama Lengkap" htmlFor="n"><input id="n" className={inputCls} value={f.fullName} maxLength={120} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
      <Field label="Username" htmlFor="u" hint="Hanya huruf dan angka, 4–30 karakter. NISN atau NIP boleh."><input id="u" className={inputCls} value={f.username} maxLength={30} autoCapitalize="none" onChange={(e) => setF({ ...f, username: e.target.value })} /></Field>
      <Field label="Peran"><Select value={f.role} onChange={(v) => setF({ ...f, role: v })} disabled={!!edit && edit.role === 'siswa'}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
      {(f.role === 'guru' || f.role === 'kepala_sekolah') && <Field label="NIP (opsional)"><input className={inputCls} value={f.nip} maxLength={30} onChange={(e) => setF({ ...f, nip: e.target.value })} /></Field>}
      {!edit && f.role === 'siswa' && <Field label="Data Siswa"><input className={inputCls} placeholder="Cari nama atau NISN (min. 2 huruf)" value={sq} onChange={(e) => setSq(e.target.value)} />
        <ul className="mt-1 max-h-40 overflow-y-auto">{(studs.data?.items ?? []).map((s) => <li key={s.id}><button type="button" onClick={() => { setF({ ...f, studentId: s.id, fullName: f.fullName || s.fullName, username: f.username || (s.nisn ?? '') }); setSq(s.fullName); }} className={cx('w-full text-left px-3 py-1.5 rounded-lg text-body-md hover:bg-surface-container-low', f.studentId === s.id && 'bg-primary-fixed')}>{s.fullName} · {s.nisn}</button></li>)}</ul></Field>}
      {!edit && <Field label="Kata Sandi Sementara" hint="Kata sandi sementara dibuat otomatis dan hanya ditampilkan sekali."><input className={inputCls} disabled placeholder="Dibuat otomatis" /></Field>}
    </Modal>
  );
}

function ImportModal({ onClose }: { onClose: () => void }) {
  const inv = useInvalidate(); const [rows, setRows] = useState<{ fullName: string; username: string; role: string; nip: string; problem?: string }[]>([]); const [run, setRun] = useState<{ done: number; fail: number } | null>(null); const [busy, setBusy] = useState(false);
  const roleOf = (s: string) => { const v = s.trim().toLowerCase().replace(/\s+/g, '_'); return ROLES.find(([k, l]) => k === v || l.toLowerCase() === s.trim().toLowerCase())?.[0] ?? ''; };
  const pick = async (f: File | null) => {
    if (!f) return; const data = parseCsv(await f.text()); const [, ...body] = data;
    setRows(body.slice(0, 200).map((c) => { const role = roleOf(c[2] ?? ''); const username = (c[1] ?? '').trim().toLowerCase(); let problem: string | undefined;
      if (!c[0]?.trim()) problem = 'Nama kosong'; else if (!USERNAME_RE.test(username)) problem = 'Username tidak valid'; else if (!role) problem = 'Peran tidak dikenal'; else if (role === 'siswa') problem = 'Akun siswa dibuat lewat “Akun Siswa per Kelas”';
      return { fullName: (c[0] ?? '').trim(), username, role, nip: (c[3] ?? '').trim(), problem }; }));
  };
  const ok = rows.filter((r) => !r.problem);
  const go = async () => {
    setBusy(true); let done = 0, fail = 0;
    for (const r of ok) { try { const x = await callGas<Rec>('admin.user.create', { username: r.username, fullName: r.fullName, role: r.role, nip: r.nip || undefined }); credStore.put({ name: r.fullName, username: x.username, tempPassword: x.tempPassword }); done++; } catch { fail++; } setRun({ done, fail }); await sleep(1100); } // batas 60 permintaan/menit
    inv('user.list'); setBusy(false);
  };
  return (
    <Modal wide title="Pratinjau Impor CSV Pengguna" sub="Kolom: nama, username, peran, nip (baris pertama = judul)" onClose={onClose} footer={<><Btn variant="soft" onClick={onClose}>Tutup</Btn><Btn loading={busy} disabled={!ok.length || !!run && !busy} onClick={go}>Impor {ok.length} Pengguna</Btn></>}>
      <label className="flex items-center gap-2 border-2 border-dashed border-outline-variant rounded-2xl p-4 cursor-pointer"><Upload className="w-5 h-5" aria-hidden />Pilih berkas CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => pick(e.target.files?.[0] ?? null)} /></label>
      {rows.length > 0 && <><p className="text-body-md">{ok.length} baris valid · {rows.length - ok.length} bermasalah</p>
        <TableWrap><thead><tr className="bg-surface-container-low">{['Nama', 'Username', 'Peran', 'Status'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-t border-surface-container"><td className={tdCls}>{r.fullName}</td><td className={tdCls}>{r.username}</td><td className={tdCls}>{ROLE_LABEL[r.role] ?? r.role}</td><td className={tdCls}>{r.problem ? <Badge tone="red">{r.problem}</Badge> : <Badge tone="green">Valid</Badge>}</td></tr>)}</tbody></TableWrap></>}
      {run && <Notice tone={run.fail ? 'amber' : 'green'}>Berhasil: {run.done} · Gagal: {run.fail}. Kata sandi sementara tersimpan di memori sesi ini; gunakan “Cetak Kartu Akun”. Jangan muat ulang halaman sebelum mencetak.</Notice>}
    </Modal>
  );
}

function BulkClass({ onClose }: { onClose: () => void }) {
  const router = useRouter(); const me = useMe(); const classes = useClasses(me.activeYear?.id); const inv = useInvalidate();
  const [cid, setCid] = useState(''); const [res, setRes] = useState<Rec | null>(null); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const go = async () => { setErr(null); setBusy(true); try { const r = await callGas<Rec>('admin.user.createBulkStudents', { classId: cid || classes.data?.items[0]?.id }); ((r.credentials ?? []) as Rec[]).forEach((c) => credStore.put({ name: c.name ?? c.username, username: c.username, tempPassword: c.tempPassword })); setRes(r); inv('user.list'); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } };
  return (
    <Modal title="Akun Siswa per Kelas" sub="Membuat akun untuk siswa di kelas yang belum punya akun (username = NISN)." onClose={onClose} footer={<><Btn variant="soft" onClick={onClose}>Tutup</Btn>{res ? <Btn onClick={() => router.push('/admin/pengguna/kartu')}>Cetak Kartu Akun</Btn> : <Btn loading={busy} onClick={go}>Buat Akun</Btn>}</>}>
      {err && <Notice tone="red">{err}</Notice>}
      <Field label="Kelas"><Select value={cid || classes.data?.items[0]?.id || ''} onChange={setCid}>{(classes.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
      {res && <Notice tone="green">Dibuat: {res.created} · Dilewati: {res.skipped} · Gagal: {(res.failed ?? []).length}. Kata sandi sementara hanya ada di halaman ini sampai dimuat ulang.</Notice>}
    </Modal>
  );
}

export default function Pengguna() {
  const router = useRouter(); const toast = useToast(); const inv = useInvalidate();
  const [role, setRole] = useState(''); const [status, setStatus] = useState(''); const [q, setQ] = useState(''); const [page, setPage] = useState(1); const [size, setSize] = useState(10);
  const list = useGas<Paged<Rec>>('user.list', { role: role || undefined, q: q || undefined, page, pageSize: size });
  const [sel, setSel] = useState<string[]>([]); const [form, setForm] = useState<Rec | 'new' | null>(null); const [cred, setCred] = useState<{ title: string; c: { name: string; username: string; tempPassword: string } } | null>(null);
  const [imp, setImp] = useState(false); const [bulk, setBulk] = useState(false); const [reset, setReset] = useState<Rec | null>(null); const [toggle, setToggle] = useState<Rec | null>(null);
  const resetM = useGasMutation<Rec>('admin.user.resetPassword'); const tog = useGasMutation(toggle?.isActive ? 'admin.user.deactivate' : 'admin.user.reactivate');
  const rows = (list.data?.items ?? []).filter((u) => !status || (status === 'aktif') === !!u.isActive);
  const print = (usernames?: string[]) => { if (usernames && !usernames.some((u) => credStore.get(u))) { toast('Kata sandi sementara hanya tersedia sesaat setelah akun dibuat atau disetel ulang.', 'err'); return; } router.push(`/admin/pengguna/kartu${usernames ? `?u=${encodeURIComponent(usernames.join(','))}` : ''}`); };
  return (
    <>
      <PageHead title="Manajemen Pengguna" right={<>
        <Btn variant="soft" onClick={() => downloadCsv('templat-pengguna.csv', [['nama', 'username', 'peran', 'nip'], ['Contoh Guru', 'contohguru01', 'guru', '198001012005011001']])}><Download className="w-4 h-4" />Unduh Templat</Btn>
        <Btn variant="soft" onClick={() => setImp(true)}><Upload className="w-4 h-4" />Impor CSV</Btn>
        <Btn variant="soft" onClick={() => setBulk(true)}>Akun Siswa per Kelas</Btn>
        <Btn variant="soft" onClick={() => print()} disabled={credStore.all().length === 0}><Printer className="w-4 h-4" />Cetak Kartu Akun</Btn>
        <Btn onClick={() => setForm('new')}><Plus className="w-4 h-4" />Buat Akun Baru</Btn></>} />
      <Card>
        <div className="flex flex-wrap gap-2 mb-4">
          <div className="relative flex-1 min-w-[200px]"><Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" aria-hidden /><input className={inputCls + ' pl-10'} placeholder="Cari nama atau username..." aria-label="Cari pengguna" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
          <Select className="w-auto" aria-label="Peran" value={role} onChange={(v) => { setRole(v); setPage(1); }}><option value="">Peran</option>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          <Select className="w-auto" aria-label="Status" value={status} onChange={setStatus}><option value="">Status</option><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></Select></div>
        {sel.length > 0 && <div className="flex items-center gap-3 bg-primary-fixed rounded-xl px-4 py-2 mb-3"><span className="text-label-lg">{sel.length} pengguna dipilih</span><Btn small variant="soft" onClick={() => print(rows.filter((r) => sel.includes(r.id)).map((r) => r.username))}>Cetak Kartu Akun</Btn><Btn small variant="ghost" onClick={() => setSel([])}>Batal pilih</Btn></div>}
        <Async q={list} isEmpty={(d) => d.items.length === 0} empty="Tidak ada pengguna yang cocok.">{(d) => <>
          <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}><input type="checkbox" aria-label="Pilih semua" className="accent-[#166534]" checked={rows.length > 0 && rows.every((r) => sel.includes(r.id))} onChange={(e) => setSel(e.target.checked ? rows.map((r) => r.id) : [])} /></th>{['Nama', 'Username', 'Peran', 'Status', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((u) => (<tr key={u.id} className="border-t border-surface-container">
              <td className={tdCls}><input type="checkbox" aria-label={`Pilih ${u.fullName}`} className="accent-[#166534]" checked={sel.includes(u.id)} onChange={() => setSel((s) => (s.includes(u.id) ? s.filter((x) => x !== u.id) : [...s, u.id]))} /></td>
              <td className={tdCls + ' font-medium'}>{u.fullName}</td><td className={tdCls}>{u.username}</td><td className={tdCls}>{ROLE_LABEL[u.role]}{u.homeroomClassName ? ` · Wali ${u.homeroomClassName}` : ''}</td>
              <td className={tdCls}><Badge tone={u.isActive ? 'green' : 'gray'}>{u.isActive ? 'Aktif' : 'Nonaktif'}</Badge></td>
              <td className={tdCls}><div className="flex gap-0.5"><IconBtn label="Ubah" onClick={() => setForm(u)}><Pencil className="w-4 h-4" /></IconBtn><IconBtn label="Setel Ulang Sandi" onClick={() => setReset(u)}><KeyRound className="w-4 h-4" /></IconBtn><IconBtn label={u.isActive ? 'Nonaktifkan' : 'Aktifkan'} onClick={() => setToggle(u)}>{u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}</IconBtn></div></td></tr>))}</tbody></TableWrap>
          <div className="flex flex-wrap items-center justify-between"><label className="text-body-sm flex items-center gap-2 pt-4">Baris per halaman<Select className="h-9 w-20" value={String(size)} onChange={(v) => { setSize(Number(v)); setPage(1); }}>{[10, 20, 40].map((n) => <option key={n}>{n}</option>)}</Select></label><Pager page={page} pageSize={size} total={d.total} onPage={setPage} unit="pengguna" /></div></>}</Async>
      </Card>
      {form && <UserForm edit={form === 'new' ? null : form} onClose={() => setForm(null)} onCreated={(c) => { credStore.put(c); setForm(null); setCred({ title: 'Akun berhasil dibuat', c }); }} />}
      {cred && <TempPass title={cred.title} cred={cred.c} onClose={() => setCred(null)} onPrint={() => print([cred.c.username])} />}
      {imp && <ImportModal onClose={() => setImp(false)} />}{bulk && <BulkClass onClose={() => setBulk(false)} />}
      {reset && <Confirm title="Setel Ulang Sandi" text={`Setel ulang sandi ${reset.fullName}? Sandi sementara baru dibuat dan sesi lama dicabut.`} confirmLabel="Setel Ulang" busy={resetM.isPending} onClose={() => setReset(null)}
        onConfirm={async () => { try { const r = await resetM.mutateAsync({ userId: reset.id }); const c = { name: reset.fullName, username: reset.username, tempPassword: r.tempPassword }; credStore.put(c); setReset(null); setCred({ title: 'Sandi berhasil disetel ulang', c }); } catch (e) { toast((e as Error).message, 'err'); setReset(null); } }} />}
      {toggle && <Confirm title={toggle.isActive ? 'Nonaktifkan pengguna' : 'Aktifkan pengguna'} text={toggle.isActive ? `Nonaktifkan ${toggle.fullName}? Pengguna tidak dapat masuk sampai diaktifkan kembali.` : `Aktifkan kembali ${toggle.fullName}?`} confirmLabel={toggle.isActive ? 'Nonaktifkan' : 'Aktifkan'} busy={tog.isPending} onClose={() => setToggle(null)}
        onConfirm={async () => { try { await tog.mutateAsync({ userId: toggle.id }); inv('user.list'); setToggle(null); toast('Status pengguna diperbarui.'); } catch (e) { toast((e as Error).message, 'err'); setToggle(null); } }} />}
    </>
  );
}
