'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Eye, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { assignmentLabel, useAssignments, useGas, useGasMutation, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { fmtDate } from '@/lib/format';
import { Async, Badge, Btn, Card, Confirm, delText, Field, IconBtn, Modal, Notice, PageHead, Pager, Select, TableWrap, inputCls, tdCls, textareaCls, thCls } from '@/components/ui';
import type { Paged, Rec } from '@/lib/types';

export default function JurnalList() {
  const me = useMe(); const k = kindOf(me); const toast = useToast(); const inv = useInvalidate();
  const teacher = k === 'guru' || k === 'wk';
  const as = useAssignments(teacher ? { teacherId: me.profile.id } : {});
  const now = new Date(); const first = new Date(now.getFullYear(), now.getMonth(), 1); const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const [aid, setAid] = useState(''); const [from, setFrom] = useState(iso(first)); const [to, setTo] = useState(iso(last)); const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const q = useGas<Paged<Rec>>('journal.list', { assignmentId: aid || undefined, from, to, status: status || undefined, page, pageSize: 5 });
  const [del, setDel] = useState<Rec | null>(null); const [unlock, setUnlock] = useState<Rec | null>(null); const [reason, setReason] = useState(''); const [err, setErr] = useState<string | null>(null);
  const rm = useGasMutation('journal.delete'); const un = useGasMutation('journal.unlock');
  const label = (r: Rec) => (r.locked || r.lockedAt ? ['Terkunci', 'gray'] : r.status === 'submitted' ? ['Terkirim', 'green'] : ['Draft', 'amber']) as [string, 'gray' | 'green' | 'amber'];
  return (
    <>
      <PageHead title="Jurnal Mengajar" right={teacher && <Link href="/jurnal/baru"><Btn><Plus className="w-4 h-4" />Buat Jurnal</Btn></Link>} />
      <Card>
        <div className="flex flex-wrap gap-2 mb-4 items-end">
          <Select className="w-auto" aria-label="Kelas · Mapel" value={aid} onChange={(v) => { setAid(v); setPage(1); }}><option value="">Kelas · Mapel</option>{(as.data?.items ?? []).map((a) => <option key={a.id} value={a.id}>{assignmentLabel(a)}</option>)}</Select>
          <input type="date" aria-label="Dari tanggal" className={inputCls + ' w-auto'} value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
          <input type="date" aria-label="Sampai tanggal" className={inputCls + ' w-auto'} value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
          <Select className="w-auto" aria-label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }}><option value="">Status</option><option value="draft">Draft</option><option value="submitted">Terkirim</option></Select>
        </div>
        <Async q={q} isEmpty={(d) => d.items.length === 0} empty="Belum ada jurnal untuk periode ini.">
          {(d) => <>
            <TableWrap><thead><tr className="bg-surface-container-low">{['Tanggal', 'Kelas · Mapel', 'Pertemuan ke-', 'Materi', 'TP Tercapai', 'Status', 'Aksi'].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
              <tbody>{d.items.map((r) => { const [l, tone] = label(r); const locked = l === 'Terkunci';
                return (
                  <tr key={r.id} className="border-t border-surface-container">
                    <td className={tdCls + ' whitespace-nowrap'}>{fmtDate(r.date)}</td><td className={tdCls}>{r.subjectName} {r.className}</td><td className={tdCls}>{r.meetingNo}</td>
                    <td className={tdCls + ' max-w-[260px] truncate'} title={r.topic}>{r.topic}</td><td className={tdCls}>{(r.objectiveCodes ?? []).join(', ')}</td>
                    <td className={tdCls}><Badge tone={tone}>{locked && <Lock className="w-3 h-3" aria-hidden />}{l}</Badge></td>
                    <td className={tdCls}><div className="flex items-center gap-1">
                      <Link href={`/jurnal/${r.id}`} aria-label={r.status === 'draft' && !locked && teacher ? 'Ubah' : 'Lihat'}><span className="w-9 h-9 inline-flex items-center justify-center rounded-full hover:bg-surface-container-low">{r.status === 'draft' && !locked && teacher ? <Pencil className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</span></Link>
                      {r.status === 'draft' && !locked && teacher && <IconBtn label="Hapus" onClick={() => setDel(r)}><Trash2 className="w-4 h-4" /></IconBtn>}
                      {locked && k === 'admin' && <Btn small variant="soft" onClick={() => { setErr(null); setReason(''); setUnlock(r); }}>Buka Kunci</Btn>}</div></td>
                  </tr>); })}</tbody></TableWrap>
            <Pager page={page} pageSize={5} total={d.total} onPage={setPage} unit="jurnal" /></>}
        </Async>
      </Card>
      {del && <Confirm title="Hapus jurnal" text={delText('jurnal ini')} busy={rm.isPending} onClose={() => setDel(null)}
        onConfirm={async () => { try { await rm.mutateAsync({ id: del.id }); inv('journal.list'); setDel(null); toast('Jurnal dihapus.'); } catch (e) { toast((e as Error).message, 'err'); setDel(null); } }} />}
      {unlock && <Modal title="Buka Kunci Jurnal" sub={`${unlock.subjectName} · ${unlock.className} · ${fmtDate(unlock.date)}`} onClose={() => setUnlock(null)}
        footer={<><Btn variant="soft" onClick={() => setUnlock(null)}>Batal</Btn><Btn loading={un.isPending} onClick={async () => {
          if (!reason.trim()) return setErr('Alasan wajib diisi.');
          try { await un.mutateAsync({ id: unlock.id, reason: reason.trim() }); inv('journal.list'); setUnlock(null); toast('Jurnal dibuka kuncinya.'); } catch (e) { setErr((e as Error).message); }
        }}>Buka Kunci</Btn></>}>
        {err && <Notice tone="red">{err}</Notice>}
        <Field label="Alasan membuka kunci *"><textarea className={textareaCls} maxLength={500} placeholder="Tuliskan alasan pembukaan kunci jurnal..." value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <p className="text-body-sm text-on-surface-variant">Tindakan ini dicatat pada log audit.</p></Modal>}
    </>
  );
}
