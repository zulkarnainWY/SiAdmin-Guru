'use client';
import { useEffect, useState } from 'react';
import { useGas, useGasMutation, useInvalidate, useToast } from '@/lib/hooks';
import { fmtNum } from '@/lib/format';
import { Async, Badge, Btn, Card, CardHead, Confirm, Field, Notice, PageHead, TableWrap, inputCls, tdCls, thCls, textareaCls } from '@/components/ui';
import type { Rec } from '@/lib/types';

const EXPORT_KEY = 'siadmin.exportedYears';
function School() {
  const q = useGas<Rec>('settings.get', {}); const toast = useToast(); const inv = useInvalidate(); const save = useGasMutation('settings.update');
  const [f, setF] = useState<Rec>({}); const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (q.data) setF(q.data); }, [q.data]);
  const logo = (file: File | null) => { if (!file) return; if (!/^image\/(png|jpeg)$/.test(file.type)) return setErr('Logo harus PNG atau JPG.'); if (file.size > 300 * 1024) return setErr('Ukuran logo maksimal 300 KB.'); const r = new FileReader(); r.onload = () => setF((s) => ({ ...s, logoDataUri: String(r.result) })); r.readAsDataURL(file); };
  const submit = async () => {
    setErr(null); if (!String(f.schoolName ?? '').trim()) return setErr('Nama sekolah wajib diisi.');
    try { await save.mutateAsync({ schoolName: f.schoolName, npsn: f.npsn, address: f.address, headmasterName: f.headmasterName, headmasterNip: f.headmasterNip, logoDataUri: f.logoDataUri, kkmDefault: Number(f.kkmDefault), journalLockDays: Number(f.journalLockDays), teacherStorageQuotaMb: Number(f.teacherStorageQuotaMb) }); inv('settings.get'); toast('Pengaturan sekolah berhasil disimpan'); } catch (e) { setErr((e as Error).message); }
  };
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Card><CardHead title="Identitas Sekolah" sub="Dipakai pada kop laporan cetak" /><Async q={q}>{() => (
      <div className="space-y-4">{err && <Notice tone="red">{err}</Notice>}
        <div className="grid md:grid-cols-2 gap-4"><Field label="Nama Sekolah"><input className={inputCls} value={f.schoolName ?? ''} onChange={set('schoolName')} /></Field><Field label="NPSN"><input className={inputCls} value={f.npsn ?? ''} onChange={set('npsn')} /></Field>
          <Field label="Nama Kepala Sekolah"><input className={inputCls} value={f.headmasterName ?? ''} onChange={set('headmasterName')} /></Field><Field label="NIP Kepala Sekolah"><input className={inputCls} value={f.headmasterNip ?? ''} onChange={set('headmasterNip')} /></Field></div>
        <Field label="Alamat"><textarea className={textareaCls} value={f.address ?? ''} onChange={set('address')} /></Field>
        <div className="grid md:grid-cols-3 gap-4"><Field label="KKM bawaan"><input type="number" className={inputCls} value={f.kkmDefault ?? ''} onChange={set('kkmDefault')} /></Field><Field label="Kunci jurnal otomatis (hari)"><input type="number" className={inputCls} value={f.journalLockDays ?? ''} onChange={set('journalLockDays')} /></Field><Field label="Kuota dokumen per guru (MB)"><input type="number" className={inputCls} value={f.teacherStorageQuotaMb ?? ''} onChange={set('teacherStorageQuotaMb')} /></Field></div>
        <Field label="Logo (PNG/JPG, maks 300 KB)"><div className="flex items-center gap-3">{f.logoDataUri && <img src={f.logoDataUri} alt="Logo sekolah" className="w-14 h-14 object-contain border border-surface-container rounded-lg" />}<input type="file" accept="image/png,image/jpeg" onChange={(e) => logo(e.target.files?.[0] ?? null)} /></div></Field>
        <div className="flex justify-end"><Btn loading={save.isPending} onClick={submit}>Simpan Pengaturan</Btn></div></div>)}</Async></Card>
  );
}
function Usage() {
  const q = useGas<Rec>('system.usage', {});
  return (
    <Card><CardHead title="Penggunaan Database" /><Async q={q}>{(d) => { const tone = d.pct >= 85 ? 'red' : d.pct >= 70 ? 'amber' : 'green'; return (
      <div className="space-y-3"><div className="flex items-center justify-between"><p className="text-label-lg">{fmtNum(d.dbSizeMb)} MB dari {fmtNum(d.quotaMb)} MB ({fmtNum(d.pct, 1)}%)</p><Badge tone={tone as 'red'}>{d.pct >= 85 ? 'Kritis' : d.pct >= 70 ? 'Perhatian' : 'Aman'}</Badge></div>
        <div className="h-2.5 bg-surface-container rounded-full overflow-hidden"><div className={`h-full ${d.pct >= 85 ? 'bg-error' : d.pct >= 70 ? 'bg-st-i' : 'bg-primary-container'}`} style={{ width: `${Math.min(100, d.pct)}%` }} /></div>
        {d.pct >= 70 && <Notice tone="amber">Penggunaan database {fmtNum(d.pct, 1)}% dari kuota. Arsipkan dan padatkan tahun ajaran lama.</Notice>}
        <p className="text-body-sm text-on-surface-variant">Dokumen (Drive): {fmtNum(d.docsUsedMb)} MB dari {fmtNum(d.driveQuotaMb)} MB</p>
        {(d.topTables ?? []).length > 0 && <TableWrap><thead><tr className="bg-surface-container-low">{['Tabel', 'Ukuran (MB)', 'Baris'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead><tbody>{(d.topTables as Rec[]).map((t) => <tr key={t.name} className="border-t border-surface-container"><td className={tdCls}>{t.name}</td><td className={tdCls}>{fmtNum(t.sizeMb, 1)}</td><td className={tdCls}>{fmtNum(t.rows)}</td></tr>)}</tbody></TableWrap>}</div>); }}</Async></Card>
  );
}
function Compact() {
  const q = useGas<{ items: Rec[] }>('archive.years', {}); const toast = useToast(); const inv = useInvalidate(); const m = useGasMutation<Rec>('year.compact'); const [y, setY] = useState<Rec | null>(null);
  const exported = (id: string) => { try { return (JSON.parse(localStorage.getItem(EXPORT_KEY) ?? '[]') as string[]).includes(id); } catch { return false; } };
  return (
    <Card><CardHead title="Pemadatan Arsip" sub="Hapus data rinci tahun lama setelah ekspor diunduh. Nilai akhir dan ringkasan kehadiran tetap tersimpan." />
      <Async q={q} isEmpty={(d) => d.items.length === 0} empty="Belum ada tahun yang diarsipkan.">{(d) => (
        <TableWrap><thead><tr className="bg-surface-container-low">{['Tahun Ajaran', 'Status Ekspor', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{d.items.map((a) => <tr key={a.id} className="border-t border-surface-container"><td className={tdCls}>{a.name}</td><td className={tdCls}>{exported(a.id) ? <Badge tone="green">Ekspor sudah diunduh</Badge> : <Badge tone="amber">Belum diekspor</Badge>}</td>
            <td className={tdCls}>{a.isCompacted ? <Badge>Sudah dipadatkan</Badge> : <Btn small variant="soft" disabled={!exported(a.id)} onClick={() => setY(a)}>Padatkan</Btn>}</td></tr>)}</tbody></TableWrap>)}</Async>
      {y && <Confirm title="Padatkan arsip" text={`Padatkan arsip ${y.name}? Data rinci presensi, nilai per butir, dan kaitan TP-jurnal akan dihapus permanen. Memerlukan verifikasi dua langkah.`} confirmLabel="Padatkan" busy={m.isPending} onClose={() => setY(null)}
        onConfirm={async () => { try { const r = await m.mutateAsync({ id: y.id, confirm: true }); inv('archive.years', 'system.usage'); toast(`Selesai. ${fmtNum(r.deletedRows)} baris dihapus, ± ${fmtNum(r.freedEstimateMb, 1)} MB dibebaskan.`); } catch (e) { toast((e as Error).message, 'err'); } setY(null); }} />}</Card>
  );
}
export default function Pengaturan() { return (<><PageHead title="Pengaturan" /><div className="space-y-5"><School /><Usage /><Compact /></div></>); }
