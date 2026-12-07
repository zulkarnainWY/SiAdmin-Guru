'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { callGas } from '@/lib/gas';
import { useGas, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { fmtDateLong, hhmm, initials } from '@/lib/format';
import { Async, Badge, Btn, Card, FilterChips, Notice, cx, inputCls } from '@/components/ui';
import type { Rec } from '@/lib/types';

type St = 'H' | 'S' | 'I' | 'A';
type Local = { status: St; note: string; state: 'saving' | 'saved' | 'failed' };
const ST: { v: St; l: string; on: string }[] = [
  { v: 'H', l: 'Hadir', on: 'bg-st-h text-white' }, { v: 'S', l: 'Sakit', on: 'bg-st-s text-white' },
  { v: 'I', l: 'Izin', on: 'bg-st-i text-white' }, { v: 'A', l: 'Alpa', on: 'bg-st-a text-white' },
];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Presensi() {
  const { sessionId } = useParams<{ sessionId: string }>(); const router = useRouter();
  const me = useMe(); const k = kindOf(me); const toast = useToast(); const inv = useInvalidate();
  const [local, setLocal] = useState<Record<string, Local>>({});
  const pending = useRef(0);
  const q = useGas<Rec>('attendance.session.get', { sessionId }, { refetchInterval: 30_000 }); // PRD A7: penyegaran 30 detik
  useEffect(() => { setLocal((l) => Object.fromEntries(Object.entries(l).filter(([, v]) => v.state !== 'saved'))); }, [q.dataUpdatedAt]);
  const [search, setSearch] = useState(''); const [flt, setFlt] = useState<'all' | St>('all'); const [busy, setBusy] = useState<string | null>(null);

  const session = q.data?.session as Rec | undefined;
  const readOnly = !!(session?.locked || session?.lockedAt) || !(k === 'guru' || k === 'wk');
  const roster = useMemo(() => ((q.data?.roster ?? []) as Rec[]).map((r) => {
    const l = local[r.studentId];
    return { ...r, status: (l?.status ?? r.status ?? 'H') as St, note: l?.note ?? r.note ?? '', state: l?.state } as Rec;
  }), [q.data, local]);
  const count = (s: St) => roster.filter((r) => r.status === s).length;

  const mark = async (studentId: string, status: St, note: string) => {
    setLocal((l) => ({ ...l, [studentId]: { status, note, state: 'saving' } }));
    pending.current++;
    for (let i = 0; i < 3; i++) { // coba otomatis 3x (PRD 7.2)
      try {
        await callGas('attendance.mark', { sessionId, studentId, status, note: status === 'H' ? undefined : note || undefined });
        setLocal((l) => ({ ...l, [studentId]: { status, note, state: 'saved' } })); pending.current--; return;
      } catch (e) {
        if ((e as { code?: string }).code === 'LOCKED' || (e as { code?: string }).code === 'FORBIDDEN') { toast((e as Error).message, 'err'); break; }
        await sleep(600 * (i + 1));
      }
    }
    pending.current--;
    setLocal((l) => ({ ...l, [studentId]: { status, note, state: 'failed' } }));
  };
  const markAll = async () => {
    setBusy('all');
    try { await callGas('attendance.markAll', { sessionId }); setLocal({}); await q.refetch(); toast('Semua siswa ditandai hadir.'); }
    catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(null); }
  };
  const finish = async () => {
    if (Object.values(local).some((l) => l.state !== 'saved')) { toast('Masih ada data yang belum tersimpan.', 'err'); return; }
    setBusy('fin');
    try { await callGas('attendance.finalize', { sessionId }); inv('attendance.session.get', 'dashboard.summary', 'attendance.recap'); toast('Presensi selesai dan masuk rekap.'); router.back(); }
    catch (e) { toast((e as Error).message, 'err'); setBusy(null); }
  };
  const shown = roster.filter((r) => (flt === 'all' || r.status === flt) && (!search || String(r.name).toLowerCase().includes(search.toLowerCase())));
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-body-sm text-on-surface-variant mb-2"><Link href="/jadwal" className="hover:underline">Jadwal</Link> › Presensi</nav>
      <Async q={q}>{() => (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
            <div><h1 className="text-headline-lg-mobile md:text-headline-lg">Presensi · {session?.subjectName} {session?.className}</h1>
              <p className="text-body-md text-on-surface-variant mt-1">{fmtDateLong(session?.date)}{session?.startTime ? ` · ${hhmm(session.startTime)}–${hhmm(session.endTime)}` : ''} <Badge tone={session?.status === 'final' ? 'gray' : 'green'}>{session?.status === 'final' ? 'Sesi Selesai' : 'Sesi Terbuka'}</Badge></p></div>
            {!readOnly && <div className="flex gap-2"><Btn variant="soft" loading={busy === 'all'} onClick={markAll}>Semua Hadir</Btn>{session?.status !== 'final' && <Btn loading={busy === 'fin'} onClick={finish}>Selesai</Btn>}</div>}
          </div>
          {readOnly && <div className="mb-4"><Notice tone="amber">{session?.locked || session?.lockedAt ? 'Data ini sudah terkunci. Hubungi admin untuk membukanya.' : 'Anda hanya dapat melihat presensi ini.'}</Notice></div>}
          {session?.autoFinalized && <div className="mb-4"><Notice tone="blue">Sesi ini difinalisasi otomatis.</Notice></div>}
          <div className="grid grid-cols-4 gap-2 md:gap-4 mb-5">{ST.map((s) => (
            <Card key={s.v} className="!p-3 md:!p-4 text-center"><span className={cx('inline-flex w-8 h-8 rounded-full items-center justify-center text-label-lg font-bold', s.on)}>{s.v}</span><p className="text-body-sm text-on-surface-variant mt-1">{s.l}</p><p className="text-headline-sm">{count(s.v)}</p></Card>))}</div>
          <Card>
            <div className="flex flex-wrap gap-3 items-center mb-4">
              <div className="relative flex-1 min-w-[180px]"><Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" aria-hidden /><input type="search" className={inputCls + ' pl-10'} placeholder="Cari nama siswa..." aria-label="Cari nama siswa" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
              <FilterChips value={flt} onChange={setFlt} options={[{ v: 'all', l: 'Semua' }, { v: 'H', l: 'H' }, { v: 'S', l: 'S' }, { v: 'I', l: 'I' }, { v: 'A', l: 'A' }]} />
            </div>
            <div className="mb-3"><h2 className="text-headline-sm">Daftar Kehadiran Siswa</h2><p className="text-body-sm text-on-surface-variant">Pilih status kehadiran untuk masing-masing siswa · Menampilkan {shown.length} siswa</p></div>
            {roster.length === 0 ? <p className="py-8 text-center text-on-surface-variant">Belum ada siswa aktif pada kelas ini.</p> : (
              <ul className="divide-y divide-surface-container">{shown.map((r, i) => (
                <li key={r.studentId} className="py-3 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-body-sm text-on-surface-variant">{i + 1}</span>
                    <span className="w-9 h-9 rounded-full bg-primary-fixed text-on-primary-fixed-variant grid place-items-center text-label-md font-semibold" aria-hidden>{initials(r.name)}</span>
                    <span className="flex-1 text-label-lg">{r.name}</span>
                    <div className="flex gap-1.5" role="group" aria-label={`Status ${r.name}`}>{ST.map((s) => (
                      <button key={s.v} type="button" disabled={readOnly} aria-pressed={r.status === s.v} aria-label={s.l} onClick={() => r.status !== s.v && mark(r.studentId, s.v, r.note)}
                        className={cx('w-11 h-11 rounded-full text-label-lg font-bold transition-all active:scale-95 disabled:opacity-60', r.status === s.v ? s.on : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container')}>{s.v}</button>))}</div>
                  </div>
                  <div className="flex items-center gap-3 pl-[72px]">
                    {r.status !== 'H' && <input className={inputCls + ' h-9 text-body-sm'} maxLength={200} disabled={readOnly} placeholder="Tambah catatan (opsional)..." aria-label={`Catatan ${r.name}`} defaultValue={r.note}
                      onBlur={(e) => { if (e.target.value !== (r.note ?? '')) mark(r.studentId, r.status, e.target.value); }} />}
                    <span className="text-body-sm whitespace-nowrap" aria-live="polite">
                      {r.state === 'failed' ? <button type="button" className="text-error underline" onClick={() => mark(r.studentId, r.status, r.note)}>Belum tersimpan. Ketuk untuk mencoba lagi.</button>
                        : r.state === 'saving' ? <span className="text-on-surface-variant">Menyimpan…</span> : <span className="text-st-h">Tersimpan ✓</span>}</span>
                  </div>
                </li>))}</ul>)}
          </Card>
        </>)}</Async>
    </>
  );
}
