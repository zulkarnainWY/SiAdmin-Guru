'use client';
import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, PlusCircle } from 'lucide-react';
import { useGas, useGasMutation, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { fmtDate, fmtMonthYear, parseDate, todayYmd, ymd } from '@/lib/format';
import { Async, Btn, Card, Empty, Field, IconBtn, PageHead, Seg, Select, cx, inputCls, textareaCls, Chip, Notice, Confirm, delText } from '@/components/ui';
import type { AppEvent } from '@/lib/types';

const TYPES: Record<string, { l: string; dot: string; chip: string }> = {
  libur: { l: 'Libur', dot: 'bg-st-a', chip: 'bg-error-container text-on-error-container' },
  ujian: { l: 'Ujian (STS/SAS)', dot: 'bg-st-i', chip: 'bg-[#FEF3C7] text-[#92400E]' },
  kegiatan: { l: 'Kegiatan Sekolah', dot: 'bg-primary-container', chip: 'bg-primary-fixed text-on-primary-fixed-variant' },
  tenggat: { l: 'Tenggat', dot: 'bg-st-s', chip: 'bg-[#E0F2FE] text-[#075985]' },
  lainnya: { l: 'Lainnya', dot: 'bg-outline', chip: 'bg-surface-container text-on-surface-variant' },
};
const ORDER = ['kegiatan', 'ujian', 'libur', 'tenggat', 'lainnya'];
const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export default function Kalender() {
  const me = useMe(); const k = kindOf(me); const toast = useToast(); const inv = useInvalidate();
  const canEdit = k === 'admin' || k === 'ks';
  const [view, setView] = useState<'bulan' | 'daftar'>('bulan');
  const [cur, setCur] = useState(() => { const d = parseDate(todayYmd())!; return new Date(d.getFullYear(), d.getMonth(), 1); });
  const days = useMemo(() => {
    const first = new Date(cur); const off = (first.getDay() + 6) % 7; const start = new Date(first); start.setDate(1 - off);
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  }, [cur]);
  const yearId = me.activeYear?.id;
  const q = useGas<{ items: AppEvent[] }>('event.list', { yearId, from: ymd(days[0]), to: ymd(days[41]) }, { enabled: !!yearId });
  const blank = { id: '', title: '', type: 'kegiatan', startDate: todayYmd(), endDate: todayYmd(), description: '' };
  const [f, setF] = useState(blank); const [err, setErr] = useState<string | null>(null); const [delOpen, setDelOpen] = useState(false);
  const save = useGasMutation('event.save'); const del = useGasMutation('event.delete');
  const evOn = (d: Date) => (q.data?.items ?? []).filter((e) => ymd(d) >= e.startDate && ymd(d) <= e.endDate);
  const today = todayYmd();
  const submit = async () => {
    setErr(null);
    if (!f.title.trim()) return setErr('Judul agenda wajib diisi.');
    if (f.endDate < f.startDate) return setErr('Tanggal selesai tidak boleh sebelum tanggal mulai.');
    try {
      await save.mutateAsync({ id: f.id || undefined, yearId, title: f.title.trim(), type: f.type, startDate: f.startDate, endDate: f.endDate, description: f.description || undefined });
      inv('event.list'); setF(blank); toast('Agenda disimpan.');
    } catch (e) { setErr((e as Error).message); }
  };
  const move = (n: number) => setCur((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  const sorted = [...(q.data?.items ?? [])].sort((a, b) => a.startDate.localeCompare(b.startDate)).filter((e) => e.endDate >= ymd(cur) );
  return (
    <>
      <PageHead title="Kalender Akademik" badge={me.activeYear && <Chip icon={<CalendarDays className="w-4 h-4" />}>Tahun Ajaran {me.activeYear.name}</Chip>}
        right={<Seg value={view} onChange={setView} options={[{ v: 'bulan', l: 'Bulan' }, { v: 'daftar', l: 'Daftar' }]} />} />
      <div className={cx('grid gap-5', canEdit ? 'lg:grid-cols-[1fr_340px]' : '')}>
        <Card>
          <div className="flex items-center justify-between mb-4">
            <IconBtn label="Bulan sebelumnya" onClick={() => move(-1)}><ChevronLeft className="w-5 h-5" /></IconBtn>
            <h2 className="text-headline-sm capitalize">{fmtMonthYear(cur)}</h2>
            <div className="flex gap-1"><IconBtn label="Bulan berikutnya" onClick={() => move(1)}><ChevronRight className="w-5 h-5" /></IconBtn>
              <Btn small variant="soft" onClick={() => { const d = parseDate(today)!; setCur(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Hari Ini</Btn></div>
          </div>
          <Async q={q}>{() => view === 'bulan' ? (
            <div role="grid" aria-label={fmtMonthYear(cur)}>
              <div className="grid grid-cols-7 text-center text-label-md text-on-surface-variant mb-1">{HARI.map((h) => <div key={h}>{h}</div>)}</div>
              <div className="grid grid-cols-7 gap-px bg-surface-container rounded-xl overflow-hidden">
                {days.map((d) => { const evs = evOn(d); const other = d.getMonth() !== cur.getMonth(); const isToday = ymd(d) === today;
                  return (
                    <div key={ymd(d)} role="gridcell" className={cx('bg-surface-container-lowest min-h-[84px] p-1.5', other && 'opacity-50')}>
                      <span className={cx('inline-flex w-6 h-6 items-center justify-center rounded-full text-label-md', isToday && 'bg-primary-container text-on-primary')}>{d.getDate()}</span>
                      <div className="space-y-0.5 mt-0.5">{evs.slice(0, 2).map((e) => (
                        <button key={e.id} type="button" onClick={() => canEdit && setF({ id: e.id, title: e.title, type: e.type, startDate: e.startDate, endDate: e.endDate, description: e.description ?? '' })}
                          className={cx('w-full text-left truncate rounded px-1 text-label-sm', TYPES[e.type]?.chip)} title={e.title}>{e.title}</button>))}
                        {evs.length > 2 && <span className="text-label-sm text-on-surface-variant">+{evs.length - 2} lagi</span>}</div>
                    </div>); })}
              </div>
            </div>
          ) : sorted.length === 0 ? <Empty>Belum ada agenda pada periode ini.</Empty> : (
            <ul className="space-y-2">{sorted.map((e) => (
              <li key={e.id}><button type="button" onClick={() => canEdit && setF({ id: e.id, title: e.title, type: e.type, startDate: e.startDate, endDate: e.endDate, description: e.description ?? '' })} className="w-full text-left flex items-center gap-3 bg-surface-container-low rounded-xl p-3">
                <span className={cx('w-2.5 h-2.5 rounded-full', TYPES[e.type]?.dot)} aria-hidden /><div className="flex-1"><p className="text-label-lg">{e.title}</p><p className="text-body-sm text-on-surface-variant">{fmtDate(e.startDate)}{e.endDate !== e.startDate && ` – ${fmtDate(e.endDate)}`} · {TYPES[e.type]?.l}</p></div></button></li>))}</ul>
          )}</Async>
          <div className="flex flex-wrap gap-3 mt-4" aria-label="Legenda">{ORDER.map((t) => <span key={t} className="inline-flex items-center gap-1.5 text-body-sm text-on-surface-variant"><span className={cx('w-2.5 h-2.5 rounded-full', TYPES[t].dot)} aria-hidden />{TYPES[t].l}</span>)}</div>
        </Card>
        {canEdit && (
          <Card className="h-fit space-y-4">
            <div><h2 className="text-headline-sm">{f.id ? 'Ubah Agenda' : 'Tambah Agenda'}</h2><p className="text-body-sm text-on-surface-variant">Jadwalkan kegiatan akademik baru</p></div>
            {err && <Notice tone="red">{err}</Notice>}
            <Field label="Judul agenda" htmlFor="jt"><input id="jt" className={inputCls} value={f.title} maxLength={200} placeholder="Contoh: Rapat Evaluasi Semester" onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Jenis"><Select value={f.type} onChange={(v) => setF({ ...f, type: v })}>{ORDER.map((t) => <option key={t} value={t}>{TYPES[t].l}</option>)}</Select></Field>
            <Field label="Tanggal mulai"><input type="date" className={inputCls} value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value, endDate: f.endDate < e.target.value ? e.target.value : f.endDate })} /></Field>
            <Field label="Tanggal selesai"><input type="date" className={inputCls} value={f.endDate} min={f.startDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></Field>
            <Field label="Keterangan"><textarea className={textareaCls} maxLength={2000} placeholder="Tambahkan catatan atau detail lokasi kegiatan..." value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <Btn className="w-full" loading={save.isPending} onClick={submit}><PlusCircle className="w-4 h-4" />Simpan Agenda</Btn>
            {f.id && <div className="flex gap-2"><Btn variant="soft" className="flex-1" onClick={() => setF(blank)}>Batal Ubah</Btn><Btn variant="danger" className="flex-1" onClick={() => setDelOpen(true)}>Hapus</Btn></div>}
          </Card>
        )}
      </div>
      {delOpen && <Confirm title="Hapus agenda" text={delText(f.title)} busy={del.isPending} onClose={() => setDelOpen(false)}
        onConfirm={async () => { try { await del.mutateAsync({ id: f.id }); inv('event.list'); setDelOpen(false); setF(blank); toast('Agenda dihapus.'); } catch (e) { toast((e as Error).message, 'err'); } }} />}
    </>
  );
}
