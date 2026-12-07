'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { CalendarDays, Clock, FlaskConical, TriangleAlert, UserCheck } from 'lucide-react';
import { callGas } from '@/lib/gas';
import { useAssignments, useGas, useGasMutation, useInvalidate, useMe, useToast } from '@/lib/hooks';
import { fmtDateLong, hhmm, todayYmd } from '@/lib/format';
import { Btn, Card, CardHead, Field, Notice, Spinner, ErrorBox, inputCls, textareaCls, cx } from '@/components/ui';
import type { Objective, Paged, Rec, ScheduleRow } from '@/lib/types';

function Form() {
  const { id } = useParams<{ id: string }>(); const sp = useSearchParams(); const router = useRouter();
  const me = useMe(); const toast = useToast(); const inv = useInvalidate();
  const isNew = id === 'baru';
  const existing = useGas<Rec>('journal.get', { id }, { enabled: !isNew });
  const j = existing.data?.journal as Rec | undefined;
  const assignmentId = isNew ? sp.get('assignmentId') ?? '' : j?.assignmentId ?? '';
  const date = isNew ? sp.get('date') ?? todayYmd() : j?.date ?? '';
  const scheduleId = isNew ? sp.get('scheduleId') ?? undefined : j?.scheduleId ?? undefined;
  const as = useAssignments(); const a = as.data?.items.find((x) => x.id === assignmentId);
  const objs = useGas<{ items: Objective[] }>('objective.list', { assignmentId }, { enabled: !!assignmentId });
  const sched = useGas<{ items: ScheduleRow[] }>('schedule.list', { assignmentId }, { enabled: !!assignmentId });
  const slot = sched.data?.items.find((s) => s.id === scheduleId);
  const prev = useGas<Paged<Rec>>('journal.list', { assignmentId, page: 1, pageSize: 1 }, { enabled: isNew && !!assignmentId });
  const events = useGas<{ items: Rec[] }>('event.list', { yearId: me.activeYear?.id, from: date, to: date }, { enabled: !!date && !!me.activeYear });
  const holiday = (events.data?.items ?? []).some((e) => e.type === 'libur');
  const sessionId: string | undefined = existing.data?.attendanceSessionId;
  const att = useGas<Rec>('attendance.session.get', { sessionId }, { enabled: !!sessionId });

  const [f, setF] = useState({ meetingNo: 1, topic: '', activities: '', method: '', obstacles: '' });
  const [sel, setSel] = useState<string[]>([]); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { if (isNew && prev.data) setF((s) => ({ ...s, meetingNo: (prev.data!.total ?? 0) + 1 })); }, [isNew, prev.data]);
  useEffect(() => {
    if (j) { setF({ meetingNo: j.meetingNo, topic: j.topic ?? '', activities: j.activities ?? '', method: j.method ?? '', obstacles: j.obstacles ?? '' }); setSel(existing.data?.objectiveIds ?? []); }
  }, [j, existing.data]);
  const save = useGasMutation<Rec>('journal.save'); const submit = useGasMutation<Rec>('journal.submit');
  const locked = !!(j?.lockedAt || j?.locked);

  const roster: Rec[] = att.data?.roster ?? [];
  const cnt = { S: 0, I: 0, A: 0, H: 0 } as Record<string, number>;
  roster.forEach((r) => { cnt[r.status] = (cnt[r.status] ?? 0) + 1; });
  const total = roster.length;

  const persist = async (): Promise<string | null> => {
    setErr(null);
    if (!f.topic.trim()) { setErr('Materi wajib diisi.'); return null; }
    const r = await save.mutateAsync({ id: isNew ? undefined : id, assignmentId, scheduleId, date, meetingNo: Number(f.meetingNo), topic: f.topic.trim(), activities: f.activities.trim(), method: f.method.trim() || undefined, obstacles: f.obstacles.trim() || undefined, objectiveIds: sel });
    return r.journal.id as string;
  };
  const run = async (kind: 'draft' | 'send') => {
    setBusy(kind);
    try {
      const jid = await persist(); if (!jid) return;
      if (kind === 'send') { if (!f.activities.trim()) { setErr('Kegiatan pembelajaran wajib diisi sebelum dikirim.'); return; } await submit.mutateAsync({ id: jid }); }
      inv('journal.list', 'journal.get', 'dashboard.summary'); toast(kind === 'send' ? 'Jurnal terkirim.' : 'Draf tersimpan.');
      if (kind === 'send') router.replace('/jurnal'); else if (isNew) router.replace(`/jurnal/${jid}`);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  };
  const openAtt = async () => {
    setBusy('att');
    try {
      const r = await callGas<Rec>('attendance.sessionOpen', { assignmentId, date, scheduleId });
      router.push(`/presensi/${r.session.id}`);
    } catch (e) { setErr((e as Error).message); setBusy(null); }
  };

  if (!isNew && existing.isLoading) return <Spinner />;
  if (!isNew && existing.isError) return <ErrorBox message={existing.error.message} onRetry={() => existing.refetch()} />;
  if (!assignmentId) return <Notice tone="amber">Pilih sesi dari <Link href="/" className="underline">jadwal hari ini</Link> untuk membuat jurnal.</Notice>;
  const ro = locked;
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-body-sm text-on-surface-variant mb-2"><Link href="/jurnal" className="hover:underline">Jurnal</Link> › {isNew ? 'Buat Jurnal' : 'Ubah Jurnal'}</nav>
      <div className="mb-5"><h1 className="text-headline-lg-mobile md:text-headline-lg">Jurnal {a?.subjectCode ?? a?.subjectName} {a?.className}</h1>
        <div className="flex flex-wrap gap-2 mt-2 text-body-sm text-on-surface-variant">
          <span className="inline-flex items-center gap-1"><FlaskConical className="w-4 h-4" aria-hidden />{a?.subjectCode ?? a?.subjectName} · {a?.className}</span>
          <span className="inline-flex items-center gap-1"><CalendarDays className="w-4 h-4" aria-hidden />{fmtDateLong(date)}</span>
          {slot && <span className="inline-flex items-center gap-1"><Clock className="w-4 h-4" aria-hidden />{hhmm(slot.startTime)}–{hhmm(slot.endTime)}</span>}</div></div>
      {holiday && <div className="mb-4 flex items-center gap-2 bg-[#FEF3C7] text-[#92400E] rounded-xl px-4 py-3 text-body-md"><TriangleAlert className="w-5 h-5 shrink-0" aria-hidden />Peringatan: Tanggal ini tercatat sebagai hari libur pada kalender akademik.<Link href="/kalender" className="ml-auto underline whitespace-nowrap">Lihat Kalender</Link></div>}
      {ro && <div className="mb-4"><Notice tone="amber">Jurnal terkunci. Minta admin membuka kunci.</Notice></div>}
      {err && <div className="mb-4"><Notice tone="red">{err}</Notice></div>}
      <div className="grid lg:grid-cols-[1fr_340px] gap-5">
        <Card className="space-y-4">
          <Field label="Pertemuan ke-" htmlFor="m"><input id="m" type="number" min={1} disabled={ro} className={inputCls + ' w-32'} value={f.meetingNo} onChange={(e) => setF({ ...f, meetingNo: Number(e.target.value) })} /></Field>
          <Field label="Materi" htmlFor="t"><textarea id="t" disabled={ro} maxLength={300} className={textareaCls} placeholder="Tuliskan pokok materi pembelajaran..." value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} /></Field>
          <Field label="Kegiatan Pembelajaran" htmlFor="k"><textarea id="k" disabled={ro} maxLength={2000} className={textareaCls} placeholder="Jelaskan alur kegiatan pendahuluan, inti, dan penutup..." value={f.activities} onChange={(e) => setF({ ...f, activities: e.target.value })} /></Field>
          <Field label="Metode" htmlFor="me"><input id="me" disabled={ro} maxLength={200} className={inputCls} placeholder="Contoh: Ceramah interaktif, diskusi, praktikum..." value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })} /></Field>
          <Field label="Kendala" htmlFor="o"><textarea id="o" disabled={ro} maxLength={2000} className={textareaCls} placeholder="Catat kendala teknis atau non-teknis selama sesi (opsional)..." value={f.obstacles} onChange={(e) => setF({ ...f, obstacles: e.target.value })} /></Field>
        </Card>
        <div className="space-y-5">
          <Card><CardHead title="TP yang Tercapai" right={<span className="text-label-md text-on-surface-variant">{sel.length} dipilih</span>} />
            {objs.isLoading ? <Spinner /> : (objs.data?.items ?? []).length === 0 ? <p className="text-body-md text-on-surface-variant">Belum ada TP. <Link href="/tujuan-pembelajaran" className="underline">Tambah TP</Link></p> : (
              <ul className="space-y-2">{objs.data!.items.map((o) => (
                <li key={o.id}><label className={cx('flex gap-3 items-start rounded-xl p-3 cursor-pointer', sel.includes(o.id) ? 'bg-primary-fixed' : 'bg-surface-container-low')}>
                  <input type="checkbox" disabled={ro} className="mt-1 accent-[#166534]" checked={sel.includes(o.id)} onChange={() => setSel((s) => (s.includes(o.id) ? s.filter((x) => x !== o.id) : [...s, o.id]))} />
                  <span><span className="block text-label-lg font-semibold">{o.code}</span><span className="block text-body-sm text-on-surface-variant">{o.description}</span></span></label></li>))}</ul>)}</Card>
          <Card><CardHead title="Presensi Sesi Ini" />
            <p className="text-body-md mb-3">{sessionId && att.data ? `H ${total - cnt.S - cnt.I - cnt.A} · S ${cnt.S} · I ${cnt.I} · A ${cnt.A}` : 'Presensi belum dibuka.'}</p>
            <Btn variant="soft" className="w-full" loading={busy === 'att'} disabled={ro && !sessionId} onClick={openAtt}><UserCheck className="w-4 h-4" />Buka Presensi</Btn></Card>
        </div>
      </div>
      {!ro && <div className="flex justify-end gap-2 mt-5"><Btn variant="soft" loading={busy === 'draft'} disabled={!!busy} onClick={() => run('draft')}>Simpan Draft</Btn><Btn loading={busy === 'send'} disabled={!!busy} onClick={() => run('send')}>Kirim</Btn></div>}
    </>
  );
}
export default function JurnalFormPage() { return <Suspense><Form /></Suspense>; }
