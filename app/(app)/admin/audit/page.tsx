'use client';
import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useGas } from '@/lib/hooks';
import { fmtDateTime } from '@/lib/format';
import { Async, Badge, Card, PageHead, Pager, Select, TableWrap, inputCls, tdCls, thCls } from '@/components/ui';
import type { Paged, Rec } from '@/lib/types';

const ACTIONS: [string, string][] = [['user.create', 'Buat akun'], ['user.rename', 'Ubah username'], ['user.deactivate', 'Nonaktifkan akun'], ['user.reactivate', 'Aktifkan akun'], ['user.resetPassword', 'Setel ulang sandi'], ['user.update', 'Ubah pengguna/peran'], ['year.activate', 'Aktifkan tahun ajaran'], ['year.archive', 'Arsipkan tahun ajaran'], ['year.compact', 'Padatkan arsip'], ['promotion.commit', 'Sahkan naik kelas'], ['transfer.student', 'Pindah kelas'], ['assignment.save', 'Simpan penugasan'], ['assignment.delete', 'Hapus penugasan'], ['journal.unlock', 'Buka kunci jurnal'], ['score.adminCorrect', 'Koreksi nilai oleh admin'], ['behavior.create', 'Tambah catatan sikap'], ['behavior.update', 'Ubah catatan sikap'], ['behavior.delete', 'Hapus catatan sikap'], ['document.delete', 'Hapus dokumen'], ['report.export', 'Ekspor laporan'], ['login.admin', 'Login admin'], ['system.dbUsageWarning', 'Peringatan penggunaan database']];
const label = (a: string) => ACTIONS.find((x) => x[0] === a)?.[1] ?? a;
export default function Audit() {
  const users = useGas<Paged<Rec>>('user.list', { page: 1, pageSize: 50 }, { staleTime: 60_000 });
  const [actor, setActor] = useState(''); const [action, setAction] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [page, setPage] = useState(1); const [open, setOpen] = useState<string | null>(null);
  const q = useGas<Paged<Rec>>('audit.list', { actorId: actor || undefined, action: action || undefined, from: from || undefined, to: to || undefined, page, pageSize: 20 });
  const rs = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  return (
    <>
      <PageHead title="Log Audit" badge={<Badge>Mode Hanya-Baca</Badge>} />
      <Card>
        <div className="flex flex-wrap gap-2 mb-4"><Select className="w-auto" aria-label="Pengguna" value={actor} onChange={rs(setActor)}><option value="">Pengguna</option>{(users.data?.items ?? []).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}</Select>
          <Select className="w-auto" aria-label="Aksi" value={action} onChange={rs(setAction)}><option value="">Aksi</option>{ACTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          <input type="date" aria-label="Dari" className={inputCls + ' w-auto'} value={from} onChange={(e) => rs(setFrom)(e.target.value)} /><input type="date" aria-label="Sampai" className={inputCls + ' w-auto'} value={to} onChange={(e) => rs(setTo)(e.target.value)} /></div>
        <Async q={q} isEmpty={(d) => d.items.length === 0} empty="Tidak ada catatan audit pada filter ini.">{(d) => <>
          <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}><span className="sr-only">Detail</span></th>{['Waktu', 'Pengguna', 'Aksi', 'Entitas', 'ID Entitas'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
            <tbody>{d.items.map((r) => (<Fragment key={r.id}>
              <tr className="border-t border-surface-container"><td className={tdCls}><button type="button" aria-label="Detail" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}</button></td>
                <td className={tdCls + ' whitespace-nowrap'}>{fmtDateTime(r.createdAt)}</td><td className={tdCls}>{r.actorName}</td><td className={tdCls}>{label(r.action)}</td><td className={tdCls}>{r.entity}</td><td className={tdCls + ' font-mono text-body-sm'}>{String(r.entityId ?? '').slice(0, 8)}</td></tr>
              {open === r.id && <tr className="bg-surface-container-low"><td /><td colSpan={5} className="px-4 py-3 text-body-sm"><p>ID lengkap: <span className="font-mono">{r.entityId}</span></p><pre className="whitespace-pre-wrap break-words mt-1">{JSON.stringify(r.metadata ?? {}, null, 2)}</pre></td></tr>}</Fragment>))}</tbody></TableWrap>
          <Pager page={page} pageSize={20} total={d.total} onPage={setPage} unit="catatan" /></>}</Async>
      </Card>
    </>
  );
}
