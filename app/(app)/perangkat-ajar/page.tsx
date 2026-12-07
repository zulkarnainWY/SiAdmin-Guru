'use client';
import { useState } from 'react';
import { Cloud, Download, ExternalLink, FileText, Link2, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useGas, useGasMutation, useInvalidate, useMe, useSubjects, useToast, useYears } from '@/lib/hooks';
import { callGas } from '@/lib/gas';
import { kindOf } from '@/lib/nav';
import { b64ToBlob, downloadBlob, faseOf, fileToBase64, fmtBytes, fmtNum, roman } from '@/lib/format';
import { Async, Badge, Btn, Card, Confirm, delText, Empty, Field, IconBtn, Modal, PageHead, Pager, Select, TableWrap, inputCls, tdCls, textareaCls, thCls, Seg, Notice } from '@/components/ui';
import type { Paged, Rec } from '@/lib/types';

const TYPES: [string, string][] = [['modul_ajar', 'Modul Ajar'], ['rpp', 'RPP'], ['atp', 'ATP'], ['prota', 'Prota'], ['promes', 'Promes'], ['bahan_ajar', 'Bahan Ajar'], ['lainnya', 'Lainnya']];
const typeLabel = (v: string) => TYPES.find((t) => t[0] === v)?.[1] ?? v;
const LEVELS = [7, 8, 9, 10, 11, 12];
const levelLabel = (g: number) => `Fase ${faseOf(g)} / Kelas ${roman(g)}`;
const MAX_BYTES = 10 * 1024 * 1024; // PRD 4.4; turun ke 5 MB bila batas body doPost kecil (lihat README)
const EXT = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'png', 'jpg', 'jpeg'];

function UploadModal({ onClose, quotaLeftMb }: { onClose: () => void; quotaLeftMb?: number }) {
  const me = useMe(); const toast = useToast(); const inv = useInvalidate();
  const subjects = useSubjects(); const years = useYears();
  const [mode, setMode] = useState<'file' | 'link'>('file');
  const [f, setF] = useState({ title: '', docType: 'modul_ajar', subjectId: '', gradeLevel: '8', yearId: me.activeYear?.id ?? '', visibility: 'private', url: '' });
  const [file, setFile] = useState<File | null>(null); const [err, setErr] = useState<string | null>(null);
  const m = useGasMutation<Rec>(mode === 'file' ? 'document.upload' : 'document.createLink');
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));
  const pick = (fl: File | null) => {
    setErr(null); if (!fl) return setFile(null);
    const ext = fl.name.split('.').pop()?.toLowerCase() ?? '';
    if (!EXT.includes(ext)) return setErr('Tipe berkas tidak diizinkan. Gunakan PDF, DOCX, PPTX, XLSX, ODT, PNG, atau JPG.');
    if (fl.size > MAX_BYTES) return setErr('Ukuran berkas melebihi 10 MB. Gunakan tautan untuk berkas yang lebih besar.');
    setFile(fl); if (!f.title) set('title', fl.name.replace(/\.[^.]+$/, ''));
  };
  const save = async () => {
    setErr(null);
    if (!f.title.trim()) return setErr('Judul dokumen wajib diisi.');
    const base = { title: f.title.trim(), docType: f.docType, subjectId: f.subjectId || undefined, gradeLevel: Number(f.gradeLevel), yearId: f.yearId, visibility: f.visibility };
    try {
      if (mode === 'file') {
        if (!file) return setErr('Pilih berkas terlebih dahulu.');
        await m.mutateAsync({ ...base, fileName: file.name, mimeType: file.type || 'application/octet-stream', contentBase64: await fileToBase64(file) });
      } else {
        if (!/^https:\/\//i.test(f.url)) return setErr('Tautan harus diawali https://');
        await m.mutateAsync({ ...base, externalUrl: f.url.trim() });
      }
      inv('document.list'); toast('Dokumen berhasil disimpan.'); onClose();
    } catch (e) { setErr((e as Error).message); }
  };
  return (
    <Modal title="Unggah Dokumen" onClose={onClose} footer={<><Btn variant="soft" onClick={onClose}>Batal</Btn><Btn loading={m.isPending} onClick={save}>Simpan</Btn></>}>
      <Seg value={mode} onChange={setMode} options={[{ v: 'file', l: 'Unggah Berkas' }, { v: 'link', l: 'Tautan https' }]} />
      {err && <Notice tone="red">{err}</Notice>}
      <Field label="Judul dokumen" htmlFor="t"><input id="t" className={inputCls} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Contoh: Modul Ajar Matematika Fase D" maxLength={200} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Jenis"><Select value={f.docType} onChange={(v) => set('docType', v)}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Mapel"><Select value={f.subjectId} onChange={(v) => set('subjectId', v)}><option value="">—</option>{(subjects.data?.items ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        <Field label="Fase/Tingkat"><Select value={f.gradeLevel} onChange={(v) => set('gradeLevel', v)}>{LEVELS.map((g) => <option key={g} value={g}>{levelLabel(g)}</option>)}</Select></Field>
        <Field label="Tahun Ajaran"><Select value={f.yearId} onChange={(v) => set('yearId', v)}>{(years.data?.items ?? []).filter((y) => !y.isArchived).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></Field>
      </div>
      <Field label="Visibilitas"><Seg value={f.visibility} onChange={(v) => set('visibility', v)} options={[{ v: 'private', l: 'Pribadi' }, { v: 'shared_school', l: 'Dibagikan ke Sekolah' }]} /></Field>
      {mode === 'file' ? (
        <label className="flex flex-col items-center gap-1 border-2 border-dashed border-outline-variant rounded-2xl p-6 text-center cursor-pointer hover:bg-surface-container-low">
          <Upload className="w-6 h-6 text-primary-container" aria-hidden />
          <span className="text-label-lg">{file ? file.name : 'Seret berkas ke sini atau pilih berkas'}</span>
          <span className="text-body-sm text-on-surface-variant">PDF, DOCX, PPTX, XLSX · maksimal 10 MB</span>
          {quotaLeftMb !== undefined && <span className="text-body-sm text-on-surface-variant">Sisa kuota {fmtNum(quotaLeftMb)} MB</span>}
          <input type="file" className="sr-only" accept={EXT.map((e) => '.' + e).join(',')} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        </label>
      ) : (
        <Field label="Tautan https"><input type="url" className={inputCls} value={f.url} onChange={(e) => set('url', e.target.value)} placeholder="https://drive.google.com/..." /></Field>
      )}
    </Modal>
  );
}

export default function PerangkatAjar() {
  const me = useMe(); const k = kindOf(me); const toast = useToast(); const inv = useInvalidate();
  const canWrite = k === 'guru' || k === 'wk';
  const subjects = useSubjects(); const years = useYears(); const settings = useGas<Rec>('settings.get', {}, { staleTime: 60_000 });
  const [page, setPage] = useState(1); const [q, setQ] = useState(''); const [docType, setDocType] = useState(''); const [subjectId, setSubjectId] = useState('');
  const [grade, setGrade] = useState(''); const [yearId, setYearId] = useState('');
  const [up, setUp] = useState(false); const [del, setDel] = useState<Rec | null>(null); const [busy, setBusy] = useState<string | null>(null);
  const list = useGas<Paged<Rec> & { quotaUsedMb?: number; quotaMb?: number }>('document.list', { scope: 'school', q: q || undefined, docType: docType || undefined, subjectId: subjectId || undefined, yearId: yearId || undefined, page, pageSize: 5 });
  const rows = (list.data?.items ?? []).filter((d) => !grade || String(d.gradeLevel) === grade);
  const quota = list.data?.quotaMb ?? settings.data?.teacherStorageQuotaMb; const used = list.data?.quotaUsedMb;
  const pct = quota && used !== undefined ? Math.min(100, Math.round((used / quota) * 100)) : null;
  const del$ = useGasMutation('document.delete');
  const open = async (d: Rec) => {
    setBusy(d.id);
    try {
      const r = await callGas<Rec>('document.download', { id: d.id });
      if (r.externalUrl) window.open(r.externalUrl, '_blank', 'noopener,noreferrer');
      else downloadBlob(r.fileName, b64ToBlob(r.contentBase64, r.mimeType));
    } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(null); }
  };
  return (
    <>
      <PageHead title="Perangkat Ajar" sub="Kelola modul ajar, ATP, bahan ajar, dan dokumen pembelajaran Anda." right={canWrite && <Btn onClick={() => setUp(true)}><Plus className="w-4 h-4" />Unggah Dokumen</Btn>} />
      {canWrite && quota !== undefined && (
        <Card className="mb-5 flex items-center gap-4"><Cloud className="w-6 h-6 text-primary-container" aria-hidden />
          <div className="flex-1"><p className="text-label-lg">Kuota Penyimpanan{pct !== null && ` · ${pct}%`}</p>
            {pct !== null && <div className="h-2 bg-surface-container rounded-full mt-1.5 overflow-hidden"><div className="h-full bg-primary-container" style={{ width: `${pct}%` }} /></div>}
            <p className="text-body-sm text-on-surface-variant mt-1">{used !== undefined ? `${fmtNum(used)} MB dari ${fmtNum(quota)} MB` : `Kuota per guru ${fmtNum(quota)} MB`}</p></div></Card>
      )}
      <Card>
        <div className="flex flex-wrap gap-2 mb-4">
          <div className="relative flex-1 min-w-[200px]"><Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" aria-hidden /><input className={inputCls + ' pl-10'} placeholder="Cari judul dokumen" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Cari judul dokumen" /></div>
          <Select className="w-auto" aria-label="Jenis" value={docType} onChange={(v) => { setDocType(v); setPage(1); }}><option value="">Jenis</option>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          <Select className="w-auto" aria-label="Mapel" value={subjectId} onChange={(v) => { setSubjectId(v); setPage(1); }}><option value="">Mapel</option>{(subjects.data?.items ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
          <Select className="w-auto" aria-label="Fase/Tingkat" value={grade} onChange={setGrade}><option value="">Fase/Tingkat</option>{LEVELS.map((g) => <option key={g} value={g}>{levelLabel(g)}</option>)}</Select>
          <Select className="w-auto" aria-label="Tahun Ajaran" value={yearId} onChange={(v) => { setYearId(v); setPage(1); }}><option value="">Tahun Ajaran</option>{(years.data?.items ?? []).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select>
        </div>
        <Async q={list} isEmpty={(d) => d.items.length === 0 && !q && !docType && !subjectId && !yearId} empty="Belum ada dokumen. Unggah modul ajar pertama Anda.">
          {(d) => rows.length === 0 ? <Empty>Tidak ada dokumen yang cocok dengan filter.</Empty> : (
            <>
              <TableWrap><thead><tr className="bg-surface-container-low">{['Judul', 'Jenis', 'Mapel', 'Fase/Tingkat', 'Tahun Ajaran', 'Visibilitas', 'Pemilik', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
                <tbody>{rows.map((r) => {
                  const mine = r.ownerId === me.profile.id;
                  return (
                    <tr key={r.id} className="border-t border-surface-container">
                      <td className={tdCls}><div className="flex items-center gap-2">{r.isLink ? <Link2 className="w-4 h-4 text-outline" aria-hidden /> : <FileText className="w-4 h-4 text-outline" aria-hidden />}<div><p className="font-medium">{r.title}</p>{!r.isLink && r.sizeBytes ? <p className="text-body-sm text-on-surface-variant">{fmtBytes(r.sizeBytes)}</p> : r.isLink ? <p className="text-body-sm text-on-surface-variant">Tautan</p> : null}</div></div></td>
                      <td className={tdCls}>{typeLabel(r.docType)}</td><td className={tdCls}>{r.subjectName ?? '–'}</td>
                      <td className={tdCls}>{r.gradeLevel ? `Fase ${faseOf(r.gradeLevel)}` : '–'}</td><td className={tdCls}>{r.yearName ?? '–'}</td>
                      <td className={tdCls}><Badge tone={r.visibility === 'private' ? 'gray' : 'green'}>{r.visibility === 'private' ? 'Pribadi' : 'Dibagikan ke Sekolah'}</Badge></td>
                      <td className={tdCls}>{r.ownerName}</td>
                      <td className={tdCls}><div className="flex gap-1">
                        <IconBtn label={r.isLink ? 'Buka tautan' : 'Unduh'} disabled={busy === r.id} onClick={() => open(r)}>{r.isLink ? <ExternalLink className="w-4 h-4" /> : <Download className="w-4 h-4" />}</IconBtn>
                        {mine && canWrite && <IconBtn label="Hapus" onClick={() => setDel(r)}><Trash2 className="w-4 h-4" /></IconBtn>}</div></td>
                    </tr>);
                })}</tbody></TableWrap>
              <Pager page={page} pageSize={5} total={d.total} onPage={setPage} unit="dokumen" />
            </>)}
        </Async>
      </Card>
      {up && <UploadModal onClose={() => setUp(false)} quotaLeftMb={quota !== undefined && used !== undefined ? Math.max(0, quota - used) : undefined} />}
      {del && <Confirm title="Hapus dokumen" text={delText(del.title)} busy={del$.isPending} onClose={() => setDel(null)}
        onConfirm={async () => { try { await del$.mutateAsync({ id: del.id }); inv('document.list'); setDel(null); toast('Dokumen dihapus.'); } catch (e) { toast((e as Error).message, 'err'); } }} />}
    </>
  );
}
