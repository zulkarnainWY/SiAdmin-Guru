'use client';
import { useEffect, useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import { assignmentLabel, useAssignments, useGas, useGasMutation, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { COG } from '@/lib/consts';
import { Async, Btn, Card, Confirm, IconBtn, Notice, PageHead, Select, TableWrap, inputCls, tdCls, thCls } from '@/components/ui';
import type { Objective, Rec } from '@/lib/types';

type Row = { objectiveId: string; indicator: string; cognitiveLevel: string; questionType: string; questionCount: number; questionNos: string; questionIds: string[] };
const BENTUK: [string, string][] = [['pg', 'Pilihan Ganda'], ['uraian', 'Uraian'], ['isian', 'Isian']];
export default function Kisi() {
  const me = useMe(); const k = kindOf(me); const toast = useToast(); const inv = useInvalidate();
  const writer = k === 'guru' || k === 'wk';
  const as = useAssignments(writer ? { teacherId: me.profile.id } : {});
  const [aid, setAid] = useState(''); useEffect(() => { if (!aid && as.data?.items[0]) setAid(as.data.items[0].id); }, [as.data, aid]);
  const objs = useGas<{ items: Objective[] }>('objective.list', { assignmentId: aid }, { enabled: !!aid });
  const list = useGas<{ items: Rec[] }>('blueprint.list', { assignmentId: aid }, { enabled: !!aid });
  const bpId = list.data?.items[0]?.id as string | undefined;
  const one = useGas<Rec>('blueprint.get', { id: bpId }, { enabled: !!bpId });
  const ass = useGas<{ items: Rec[] }>('assessment.list', { assignmentId: aid }, { enabled: !!aid });
  const [rows, setRows] = useState<Row[]>([]); const [delIdx, setDelIdx] = useState<number | null>(null);
  useEffect(() => {
    if (!aid) return;
    if (!bpId) { setRows([]); return; }
    if (one.data) setRows(((one.data.items ?? []) as Rec[]).map((i) => ({ objectiveId: i.objectiveId, indicator: i.indicator ?? '', cognitiveLevel: i.cognitiveLevel ?? 'C1', questionType: i.questionType ?? 'pg', questionCount: i.questionCount ?? 0, questionNos: i.questionNos ?? '', questionIds: i.questionIds ?? [] })));
  }, [aid, bpId, one.data]);
  const total = rows.reduce((s, r) => s + (Number(r.questionCount) || 0), 0);
  const linked = (ass.data?.items ?? []).find((a) => a.blueprintId === bpId && bpId);
  const save = useGasMutation('blueprint.save');
  const cur = as.data?.items.find((a) => a.id === aid);
  const upd = (i: number, p: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const add = () => setRows((rs) => [...rs, { objectiveId: objs.data?.items[0]?.id ?? '', indicator: '', cognitiveLevel: 'C1', questionType: 'pg', questionCount: 1, questionNos: '', questionIds: [] }]);
  const submit = async () => {
    if (rows.some((r) => !r.objectiveId)) return toast('Setiap baris wajib memilih TP.', 'err');
    try { await save.mutateAsync({ id: bpId, assignmentId: aid, title: one.data?.blueprint?.title ?? `Kisi-kisi ${cur ? assignmentLabel(cur) : ''}`, items: rows.map((r) => ({ objectiveId: r.objectiveId, indicator: r.indicator, cognitiveLevel: r.cognitiveLevel, questionType: r.questionType, questionCount: Number(r.questionCount), questionIds: r.questionIds })) }); inv('blueprint.list', 'blueprint.get'); toast('Kisi-kisi disimpan.'); }
    catch (e) { toast((e as Error).message, 'err'); }
  };
  const sel = 'h-9 px-2 rounded-lg bg-surface-container-low text-body-sm border border-transparent';
  return (
    <>
      <PageHead title="Kisi-kisi" right={<>
        <Select className="w-auto" aria-label="Penugasan" value={aid} onChange={setAid}>{(as.data?.items ?? []).map((a) => <option key={a.id} value={a.id}>{assignmentLabel(a)}</option>)}</Select>
        {writer && <Btn variant="soft" onClick={add} disabled={!aid}><Plus className="w-4 h-4" />Tambah Baris</Btn>}
        <Btn variant="soft" onClick={() => window.print()}><Printer className="w-4 h-4" />Cetak</Btn>
        {writer && <Btn loading={save.isPending} onClick={submit} disabled={!aid}>Simpan</Btn>}</>} />
      <Card>
        <Async q={list} isEmpty={() => false}>{() => rows.length === 0 ? <p className="py-8 text-center text-on-surface-variant">Belum ada baris kisi-kisi. Pilih “Tambah Baris”.</p> : (
          <TableWrap><thead><tr className="bg-surface-container-low">{['No', 'Tujuan Pembelajaran', 'Indikator Soal', 'Level Kognitif', 'Bentuk Soal', 'Jumlah Soal', 'Nomor Soal', 'Aksi'].map((h) => <th key={h} className={thCls + (h === 'Aksi' ? ' print:hidden' : '')}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={i} className="border-t border-surface-container">
                <td className={tdCls}>{i + 1}</td>
                <td className={tdCls}><select aria-label="TP" className={sel} disabled={!writer} value={r.objectiveId} onChange={(e) => upd(i, { objectiveId: e.target.value })}>{(objs.data?.items ?? []).map((o) => <option key={o.id} value={o.id}>{o.code}</option>)}</select></td>
                <td className={tdCls}><input aria-label="Indikator" className={inputCls + ' h-9 min-w-[220px]'} disabled={!writer} maxLength={500} value={r.indicator} onChange={(e) => upd(i, { indicator: e.target.value })} /></td>
                <td className={tdCls}><select aria-label="Level kognitif" className={sel} disabled={!writer} value={r.cognitiveLevel} onChange={(e) => upd(i, { cognitiveLevel: e.target.value })}>{COG.map((c) => <option key={c} value={c.slice(0, 2)}>{c.slice(0, 2)}</option>)}</select></td>
                <td className={tdCls}><select aria-label="Bentuk soal" className={sel} disabled={!writer} value={r.questionType} onChange={(e) => upd(i, { questionType: e.target.value })}>{BENTUK.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></td>
                <td className={tdCls}><input type="number" min={0} aria-label="Jumlah soal" className={inputCls + ' h-9 w-20'} disabled={!writer} value={r.questionCount} onChange={(e) => upd(i, { questionCount: Number(e.target.value) })} /></td>
                <td className={tdCls}><input aria-label="Nomor soal" className={inputCls + ' h-9 w-24'} disabled={!writer} value={r.questionNos} onChange={(e) => upd(i, { questionNos: e.target.value })} /></td>
                <td className={tdCls + ' print:hidden'}>{writer && <IconBtn label="Hapus baris" onClick={() => setDelIdx(i)}><Trash2 className="w-4 h-4" /></IconBtn>}</td></tr>))}
              <tr className="border-t-2 border-surface-container"><td colSpan={5} className={tdCls + ' text-right font-semibold'}>Total soal:</td><td className={tdCls + ' font-semibold'}>{total}</td><td colSpan={2} /></tr></tbody></TableWrap>)}</Async>
        {linked && Number(linked.itemCount) !== total && <div className="mt-4"><Notice tone="amber">Total soal ({total}) tidak sama dengan jumlah butir pada asesmen terkait ({linked.itemCount}).</Notice></div>}
      </Card>
      {delIdx !== null && <Confirm title="Hapus Baris Kisi-kisi?" text="Apakah Anda yakin ingin menghapus baris ini? Tindakan ini tidak dapat dibatalkan." onClose={() => setDelIdx(null)} onConfirm={() => { setRows((rs) => rs.filter((_, j) => j !== delIdx)); setDelIdx(null); }} />}
    </>
  );
}
