'use client';
import { useState } from 'react';
import { Download, Lock } from 'lucide-react';
import { callGas } from '@/lib/gas';
import { useGas, useGasMutation, useInvalidate, useMe, useToast, useYears } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { downloadXlsx, fmtDate } from '@/lib/format';
import { Async, Badge, Btn, Card, Confirm, Empty, Modal, Notice, PageHead, TableWrap, tdCls, thCls } from '@/components/ui';
import type { Rec } from '@/lib/types';

const KINDS: [string, string][] = [['nilai', 'Buka Nilai'], ['kehadiran', 'Buka Kehadiran'], ['jurnal', 'Buka Jurnal']];
const rowsOf = (d: Rec): Rec[] => (d.items ?? d.rows ?? (Object.values(d).find((v) => Array.isArray(v)) as Rec[]) ?? []) as Rec[];
const EXPORT_KEY = 'siadmin.exportedYears'; // hanya ID tahun

async function fetchAll(yearId: string, kind: string): Promise<Rec[]> {
  const out: Rec[] = []; for (let p = 1; p <= 200; p++) { const d = await callGas<Rec>('archive.get', { yearId, kind, page: p, pageSize: 50 }); const r = rowsOf(d); out.push(...r); if (r.length < 50) break; } return out;
}
function GenericTable({ rows }: { rows: Rec[] }) {
  if (rows.length === 0) return <Empty>Tidak ada data.</Empty>;
  const keys = Object.keys(rows[0]).filter((k) => typeof rows[0][k] !== 'object');
  return <TableWrap><thead><tr className="bg-surface-container-low">{keys.map((k) => <th key={k} className={thCls}>{k}</th>)}</tr></thead><tbody>{rows.slice(0, 100).map((r, i) => <tr key={i} className="border-t border-surface-container">{keys.map((k) => <td key={k} className={tdCls}>{String(r[k] ?? '')}</td>)}</tr>)}</tbody></TableWrap>;
}

export default function Arsip() {
  const me = useMe(); const k = kindOf(me); const toast = useToast(); const inv = useInvalidate();
  const q = useGas<{ items: Rec[] }>('archive.years', {}); const years = useYears();
  const [view, setView] = useState<{ y: Rec; kind: string } | null>(null); const [busy, setBusy] = useState<string | null>(null); const [arch, setArch] = useState(false);
  const data = useGas<Rec>('archive.get', { yearId: view?.y.id, kind: view?.kind, page: 1, pageSize: 50 }, { enabled: !!view });
  const active = years.data?.items.find((y) => y.isActive); const ar = useGasMutation('year.archive');
  const exportAll = async (y: Rec) => {
    setBusy(y.id);
    try { const filled: { name: string; rows: (string | number)[][] }[] = [];
      for (const [kind, label] of KINDS) { const rows = await fetchAll(y.id, kind); const keys = rows[0] ? Object.keys(rows[0]).filter((c) => typeof rows[0][c] !== 'object') : []; filled.push({ name: label.replace('Buka ', ''), rows: [keys, ...rows.map((r) => keys.map((c) => r[c]))] as (string | number)[][] }); }
      await downloadXlsx(`arsip-${String(y.name).replace('/', '-')}.xlsx`, filled);
      try { const cur = JSON.parse(localStorage.getItem(EXPORT_KEY) ?? '[]') as string[]; localStorage.setItem(EXPORT_KEY, JSON.stringify(Array.from(new Set([...cur, y.id])))); } catch { /* abaikan */ }
      toast('Ekspor lengkap diunduh.'); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(null); }
  };
  return (
    <>
      <PageHead title="Arsip Tahun Ajaran" right={k === 'admin' && active && <Btn variant="soft" onClick={() => setArch(true)}>Arsipkan Tahun Ajaran Aktif</Btn>} />
      <div className="mb-4"><Notice tone="blue"><Lock className="w-4 h-4 inline mr-1" aria-hidden />Data arsip bersifat hanya baca dan tidak dapat diubah.</Notice></div>
      <Async q={q} isEmpty={(d) => d.items.length === 0} empty="Belum ada tahun ajaran yang diarsipkan.">{(d) => (
        <div className="grid md:grid-cols-2 gap-5">{d.items.map((y) => (
          <Card key={y.id} className="space-y-3"><div className="flex items-start justify-between"><div><h2 className="text-headline-sm">{y.name}</h2><p className="text-body-sm text-on-surface-variant">Diarsipkan · {fmtDate(y.archivedAt)}</p></div><div className="flex gap-1.5"><Badge>Hanya Baca</Badge><Badge tone={y.isCompacted ? 'amber' : 'green'}>{y.isCompacted ? 'Dipadatkan' : 'Data lengkap'}</Badge></div></div>
            <div className="flex flex-wrap gap-2">{KINDS.map(([kind, l]) => <Btn key={kind} small variant="soft" disabled={y.isCompacted && kind !== 'nilai' && kind !== 'kehadiran'} onClick={() => setView({ y, kind })}>{l}</Btn>)}
              {k === 'admin' && <Btn small loading={busy === y.id} onClick={() => exportAll(y)}><Download className="w-4 h-4" />Unduh Ekspor Lengkap</Btn>}</div>
            {y.isCompacted && <p className="text-body-sm text-on-surface-variant">Arsip ini sudah dipadatkan: hanya nilai akhir dan ringkasan kehadiran yang tersedia.</p>}</Card>))}</div>)}</Async>
      {view && <Modal wide title={`${KINDS.find((x) => x[0] === view.kind)?.[1].replace('Buka ', '')} · ${view.y.name}`} sub="Hanya baca" onClose={() => setView(null)}><Async q={data} isEmpty={(d) => rowsOf(d).length === 0} empty="Tidak ada data.">{(d) => <GenericTable rows={rowsOf(d)} />}</Async></Modal>}
      {arch && active && <Confirm title="Arsipkan tahun ajaran aktif" text={`Arsipkan ${active.name}? Data menjadi hanya-baca. Tindakan ini memerlukan verifikasi dua langkah dan tidak dapat dibatalkan.`} confirmLabel="Arsipkan" busy={ar.isPending} onClose={() => setArch(false)} onConfirm={async () => { try { await ar.mutateAsync({ id: active.id }); inv('archive.years', 'year.list', 'auth.me'); toast('Tahun ajaran diarsipkan.'); } catch (e) { toast((e as Error).message, 'err'); } setArch(false); }} />}
    </>
  );
}
