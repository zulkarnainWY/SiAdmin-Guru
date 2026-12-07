'use client';
import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { assignmentLabel, useAssignments, useGas, useGasMutation, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { fmtNum, termLabel } from '@/lib/format';
import { Async, Badge, Btn, Card, CardHead, Confirm, delText, Field, IconBtn, Modal, Notice, PageHead, Select, TableWrap, inputCls, tdCls, textareaCls, thCls } from '@/components/ui';
import type { Objective } from '@/lib/types';

export default function TP() {
  const me = useMe(); const toast = useToast(); const inv = useInvalidate();
  const as = useAssignments({ teacherId: me.profile.id });
  const [aid, setAid] = useState('');
  useEffect(() => { if (!aid && as.data?.items[0]) setAid(as.data.items[0].id); }, [as.data, aid]);
  const cur = as.data?.items.find((a) => a.id === aid);
  const q = useGas<{ items: Objective[] }>('objective.list', { assignmentId: aid }, { enabled: !!aid });
  const [edit, setEdit] = useState<Partial<Objective> | null>(null); const [del, setDel] = useState<Objective | null>(null); const [err, setErr] = useState<string | null>(null);
  const save = useGasMutation('objective.save'); const rm = useGasMutation('objective.delete');
  const items = q.data?.items ?? [];
  const done = items.filter((o) => o.achieved).length; const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  const submit = async () => {
    setErr(null);
    if (!edit?.code?.trim() || !edit.description?.trim()) return setErr('Kode dan tujuan pembelajaran wajib diisi.');
    try {
      await save.mutateAsync({ id: edit.id, assignmentId: aid, code: edit.code.trim(), description: edit.description.trim(), sortOrder: Number(edit.sortOrder ?? items.length + 1), semesterId: me.activeSemester?.id, masteryThreshold: edit.masteryThreshold ? Number(edit.masteryThreshold) : undefined });
      inv('objective.list', 'objective.list.all'); setEdit(null); toast('TP disimpan.');
    } catch (e) { setErr((e as Error).message); }
  };
  return (
    <>
      <PageHead title="Tujuan Pembelajaran" right={<>
        <Select className="w-auto" aria-label="Kelas dan mapel" value={aid} onChange={setAid}>{(as.data?.items ?? []).map((a) => <option key={a.id} value={a.id}>{assignmentLabel(a)} · {termLabel(me.activeSemester?.term)}</option>)}</Select>
        <Btn disabled={!aid} onClick={() => { setErr(null); setEdit({ sortOrder: items.length + 1, masteryThreshold: 75 }); }}>+ Tambah TP</Btn></>} />
      {as.data && as.data.items.length === 0 && <Notice tone="amber">Anda belum memiliki penugasan mengajar. Hubungi admin sekolah.</Notice>}
      <div className="grid lg:grid-cols-[1fr_320px] gap-5 mt-2">
        <Card><CardHead title="Daftar Tujuan Pembelajaran" sub={`Semester ${termLabel(me.activeSemester?.term)} · Tahun Ajaran ${me.activeYear?.name ?? ''}`} />
          <Async q={q} isEmpty={(d) => d.items.length === 0} empty="Belum ada tujuan pembelajaran untuk penugasan ini.">
            {(d) => <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}>Kode</th><th className={thCls}>Tujuan Pembelajaran</th><th className={thCls}>Status</th><th className={thCls}>Aksi</th></tr></thead>
              <tbody>{d.items.map((o) => (
                <tr key={o.id} className="border-t border-surface-container"><td className={tdCls + ' font-semibold'}>{o.code}</td><td className={tdCls}>{o.description}</td>
                  <td className={tdCls}><Badge tone={o.achieved ? 'green' : 'amber'}>{o.achieved ? 'Tercapai' : 'Belum'}</Badge></td>
                  <td className={tdCls}><div className="flex gap-1"><IconBtn label="Ubah" onClick={() => { setErr(null); setEdit(o); }}><Pencil className="w-4 h-4" /></IconBtn><IconBtn label="Hapus" onClick={() => setDel(o)}><Trash2 className="w-4 h-4" /></IconBtn></div></td></tr>))}</tbody></TableWrap>}
          </Async></Card>
        <Card className="h-fit"><CardHead title="Progres Ketercapaian" sub={cur ? `${assignmentLabel(cur)} · ${termLabel(me.activeSemester?.term)}` : ''} />
          <div className="flex flex-col items-center gap-3">
            <div role="img" aria-label={`${pct}% tercapai`} className="w-36 h-36 rounded-full grid place-items-center" style={{ background: `conic-gradient(#166534 ${pct * 3.6}deg, #edeef0 0)` }}>
              <div className="w-24 h-24 bg-surface-container-lowest rounded-full grid place-items-center text-center"><span className="text-body-sm">{done} dari {items.length} TP</span></div></div>
            <p className="text-label-lg">{fmtNum(pct)}% Tercapai</p>
            <div className="w-full text-body-md space-y-1"><div className="flex justify-between"><span>Tercapai</span><span>{done} TP</span></div><div className="flex justify-between"><span>Belum</span><span>{items.length - done} TP</span></div></div>
          </div></Card>
      </div>
      {edit && <Modal title={edit.id ? 'Ubah TP' : 'Tambah TP'} onClose={() => setEdit(null)} footer={<><Btn variant="soft" onClick={() => setEdit(null)}>Batal</Btn><Btn loading={save.isPending} onClick={submit}>Simpan</Btn></>}>
        {err && <Notice tone="red">{err}</Notice>}
        <Field label="Kode" htmlFor="c"><input id="c" className={inputCls} maxLength={20} placeholder="TP-1.1" value={edit.code ?? ''} onChange={(e) => setEdit({ ...edit, code: e.target.value })} /></Field>
        <Field label="Tujuan Pembelajaran"><textarea className={textareaCls} maxLength={2000} value={edit.description ?? ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Urutan"><input type="number" className={inputCls} value={edit.sortOrder ?? ''} onChange={(e) => setEdit({ ...edit, sortOrder: Number(e.target.value) })} /></Field>
          <Field label="Ambang ketuntasan (%)"><input type="number" min={0} max={100} className={inputCls} value={edit.masteryThreshold ?? ''} onChange={(e) => setEdit({ ...edit, masteryThreshold: Number(e.target.value) })} /></Field></div>
      </Modal>}
      {del && <Confirm title="Hapus TP" text={delText(del.code)} busy={rm.isPending} onClose={() => setDel(null)}
        onConfirm={async () => { try { await rm.mutateAsync({ id: del.id }); inv('objective.list', 'objective.list.all'); setDel(null); toast('TP dihapus.'); } catch (e) { toast((e as Error).message, 'err'); setDel(null); } }} />}
    </>
  );
}
