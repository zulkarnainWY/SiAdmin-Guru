'use client';
import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, FileSpreadsheet, Printer } from 'lucide-react';
import { callGas } from '@/lib/gas';
import { useGas, useMe, useToast } from '@/lib/hooks';
import { REPORTS } from '@/lib/reports';
import { downloadXlsx, fmtDate } from '@/lib/format';
import { Async, Btn } from '@/components/ui';
import type { Rec } from '@/lib/types';

function Inner() {
  const sp = useSearchParams(); const router = useRouter(); const me = useMe(); const toast = useToast();
  const type = sp.get('type') ?? ''; const def = REPORTS.find((r) => r.key === type);
  const params: Record<string, string> = {}; sp.forEach((v, k) => { if (k !== 'type') params[k] = v; });
  const q = useGas<Rec>('report.data', { type, params }, { enabled: !!type });
  const st = useGas<Rec>('settings.get', {}, { staleTime: 60_000 });
  const cols = (q.data?.columns ?? []) as { key: string; label: string }[]; const rows = (q.data?.rows ?? []) as Rec[];
  useEffect(() => { // atur orientasi kertas
    const el = document.createElement('style'); el.textContent = `@page { size: A4 ${def?.landscape ? 'landscape' : 'portrait'}; margin: 15mm; @bottom-right { content: "Halaman " counter(page) " dari " counter(pages); font-size: 9pt; } }`;
    document.head.appendChild(el); return () => { el.remove(); };
  }, [def]);
  const log = (format: 'pdf' | 'xlsx') => callGas('report.logExport', { type, format, params }).catch(() => undefined);
  const s = st.data ?? {}; const m = q.data?.meta ?? {};
  return (
    <div className="bg-surface-container min-h-screen print:bg-white">
      <div className="no-print sticky top-0 z-20 bg-surface-container-lowest shadow-sm px-4 py-3 flex flex-wrap items-center gap-2">
        <Btn variant="soft" small onClick={() => router.back()}><ChevronLeft className="w-4 h-4" />Kembali</Btn><span className="flex-1 text-label-lg">{def?.label ?? 'Laporan'}</span>
        <Btn variant="soft" small disabled={!q.data} onClick={async () => { await downloadXlsx(`${type}.xlsx`, [{ name: def?.label ?? 'Laporan', rows: [cols.map((c) => c.label), ...rows.map((r) => cols.map((c) => r[c.key]))] }]); log('xlsx'); }}><FileSpreadsheet className="w-4 h-4" />Unduh Excel</Btn>
        <Btn small disabled={!q.data} onClick={() => { log('pdf'); window.print(); }}><Printer className="w-4 h-4" />Cetak / Simpan PDF</Btn></div>
      <div className="max-w-[900px] mx-auto my-6 print:my-0 bg-white p-10 print:p-0 shadow-card print:shadow-none text-black">
        <Async q={q} isEmpty={() => false}>{() => (<>
          <header className="flex items-center gap-4 border-b-2 border-black pb-3 mb-4">
            {s.logoDataUri && <img src={s.logoDataUri} alt="" className="w-16 h-16 object-contain" />}
            <div className="flex-1 text-center"><p className="text-lg font-bold uppercase">{s.schoolName ?? 'Nama Sekolah'}</p><p className="text-sm">{s.npsn ? `NPSN ${s.npsn}` : ''}</p><p className="text-sm">{s.address}</p></div>{s.logoDataUri && <div className="w-16" />}</header>
          <h1 className="text-center text-lg font-bold uppercase">{m.title ?? def?.label}</h1>
          <p className="text-center text-sm mb-4">{m.subtitle ?? m.period ?? ''}</p>
          {rows.length === 0 ? <p className="text-center py-8">Tidak ada data pada periode ini.</p> : (
            <table className="w-full border-collapse text-sm"><thead><tr>{cols.map((c) => <th key={c.key} className="border border-black px-2 py-1 bg-gray-100 text-left">{c.label}</th>)}</tr></thead>
              <tbody>{rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c.key} className="border border-black px-2 py-1">{String(r[c.key] ?? '')}</td>)}</tr>)}</tbody></table>)}
          {q.data?.summary && <p className="text-sm mt-3">{typeof q.data.summary === 'string' ? q.data.summary : Object.entries(q.data.summary).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>}
          <div className="grid grid-cols-2 gap-10 mt-12 text-sm text-center break-inside-avoid">
            <div><p>Mengetahui,</p><p>Kepala Sekolah</p><div className="h-16" /><p className="font-bold underline">{s.headmasterName ?? '………………'}</p><p>{s.headmasterNip ? `NIP ${s.headmasterNip}` : ''}</p></div>
            <div><p>{fmtDate(new Date().toISOString())}</p><p>{me.profile.role === 'guru' ? 'Guru Mata Pelajaran' : 'Petugas'}</p><div className="h-16" /><p className="font-bold underline">{me.profile.fullName}</p><p>{me.profile.nip ? `NIP ${me.profile.nip}` : ''}</p></div></div>
          <p className="text-xs text-gray-600 mt-6">Dicetak oleh {me.profile.fullName} pada {fmtDate(new Date().toISOString())}</p></>)}</Async>
      </div>
    </div>
  );
}
export default function Cetak() { return <Suspense><Inner /></Suspense>; }
