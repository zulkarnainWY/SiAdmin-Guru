'use client';
import Link from 'next/link';
import { Bell, CalendarDays, CheckCircle2, AlertTriangle, ArrowUpRight, Clock, PenLine } from 'lucide-react';
import { useGas, useMe } from '@/lib/hooks';
import { kindOf } from '@/lib/nav';
import { fmtDateLong, fmtDate, fmtNum, fmtPct, firstName, hhmm, termLabel, todayYmd } from '@/lib/format';
import { Async, Badge, BarChartBlock, Card, CardHead, Chip, Empty, TableWrap, cx, tdCls, thCls } from '@/components/ui';
import type { Rec } from '@/lib/types';

const nowHm = () => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta' }).format(new Date());
const levelTone = (s: string) => (s === 'lengkap' ? 'green' : s === 'sebagian' ? 'amber' : 'red') as 'green' | 'amber' | 'red';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Header({ greet }: { greet: string }) {
  const me = useMe();
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
      <h1 className="text-headline-lg-mobile md:text-headline-lg">{greet}, <span className="text-outline font-normal">{firstName(me.profile.fullName)}</span></h1>
      <div className="flex gap-2 flex-wrap">
        {me.activeYear && <Chip icon={<CalendarDays className="w-4 h-4" />}>{me.activeYear.name}{me.activeSemester ? ` · ${termLabel(me.activeSemester.term)}` : ''}</Chip>}
        {me.isHomeroom && me.profile.role === 'guru' && <Chip>Wali Kelas {me.homeroomClassName ?? ''}</Chip>}
      </div>
    </div>
  );
}

function Guru() {
  const q = useGas<Rec>('dashboard.summary', {});
  const me = useMe();
  const today = todayYmd(); const now = nowHm();
  return (
    <>
      <Header greet="Selamat Datang" />
      <Async q={q} isEmpty={(d) => !(d.todaySchedule?.length || d.materialProgress?.length || d.reminders?.length) && !me.activeYear} empty="Anda belum memiliki penugasan mengajar. Hubungi admin sekolah.">
        {(d) => (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5">
              <CardHead title="Jadwal Hari Ini" sub={fmtDateLong(today)} />
              {(d.todaySchedule ?? []).length === 0 ? <Empty>Tidak ada jadwal mengajar hari ini.</Empty> : (
                <ul className="space-y-3">
                  {(d.todaySchedule as Rec[]).map((s, i) => {
                    const on = hhmm(s.startTime) <= now && now <= hhmm(s.endTime);
                    const href = `/jurnal/baru?assignmentId=${s.assignmentId}&scheduleId=${s.scheduleId ?? s.id}&date=${today}`;
                    return (
                      <li key={s.scheduleId ?? s.id ?? i} className={cx('rounded-2xl p-4', on ? 'bg-primary-fixed' : 'bg-surface-container-low')}>
                        <div className="flex items-start justify-between gap-2">
                          <div>{on && <Badge tone="green">Berlangsung</Badge>}
                            <p className="text-label-lg font-semibold mt-1">{s.subjectName} · {s.className}{s.jamLabel ? ` · ${s.jamLabel}` : ''}</p>
                            <p className="text-body-sm text-on-surface-variant">{hhmm(s.startTime)}–{hhmm(s.endTime)}</p></div>
                          <Link href={href} aria-label="Isi Jurnal & Presensi" className="text-primary-container"><ArrowUpRight className="w-5 h-5" /></Link>
                        </div>
                        {on && <Link href={href} className="mt-3 inline-flex items-center gap-2 bg-primary-container text-on-primary rounded-full px-4 py-2 text-label-lg"><PenLine className="w-4 h-4" />Isi Jurnal & Presensi</Link>}
                        {!on && <Clock className="w-4 h-4 text-on-surface-variant mt-2" aria-hidden />}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
            <Card className="lg:col-span-7">
              <CardHead title="Progres Ketercapaian Materi" sub={`Capaian silabus semester ${termLabel(me.activeSemester?.term).toLowerCase()}`} />
              <BarChartBlock colHead={['Kelas', 'Ketercapaian']} rows={(d.materialProgress ?? []).map((r: Rec) => ({ label: r.label ?? `${r.subjectName} ${r.className}`, value: r.pct }))} />
            </Card>
            <Card className="lg:col-span-6">
              <CardHead title="Tren Kehadiran" sub="Rata-rata 4 minggu terakhir" />
              <BarChartBlock colHead={['Periode', 'Kehadiran']} rows={(d.attendanceTrend ?? []).map((r: Rec) => ({ label: r.label, value: r.pct }))} />
            </Card>
            <Card className="lg:col-span-6">
              <CardHead title="Distribusi Nilai" sub="Rekapitulasi asesmen formatif seluruh kelas" />
              <BarChartBlock unit=" siswa" max={Math.max(1, ...(d.scoreDistribution ?? []).map((r: Rec) => r.count))} colHead={['Rentang Nilai', 'Jumlah Siswa']} rows={(d.scoreDistribution ?? []).map((r: Rec) => ({ label: r.label, value: r.count }))} />
            </Card>
            <Card className="lg:col-span-12">
              <CardHead title="Pengingat" sub="Tindak lanjut administrasi guru" right={<Bell className="w-5 h-5 text-on-surface-variant" aria-hidden />} />
              {(d.reminders ?? []).length === 0 ? <Empty>Tidak ada pengingat.</Empty> : (
                <ul className="grid md:grid-cols-2 gap-3">
                  {(d.reminders as Rec[]).map((r, i) => (
                    <li key={i} className="flex gap-3 bg-surface-container-low rounded-2xl p-4">
                      {r.level === 'warning' || r.level === 'late' ? <AlertTriangle className="w-5 h-5 text-st-i shrink-0" aria-hidden /> : <CheckCircle2 className="w-5 h-5 text-primary-container shrink-0" aria-hidden />}
                      <div><p className="text-label-lg font-semibold">{r.title} {(r.level === 'warning' || r.level === 'late') && <Badge tone="amber">Perlu Tindakan</Badge>}</p>
                        {r.detail && <p className="text-body-sm text-on-surface-variant">{r.detail}</p>}</div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </Async>
    </>
  );
}

function Pimpinan() {
  const q = useGas<Rec>('dashboard.summary', {});
  const me = useMe();
  return (
    <>
      <Header greet="Selamat Datang" />
      <Async q={q}>
        {(d) => (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5"><CardHead title="Kehadiran per Kelas" sub="Persentase kehadiran siswa minggu ini" />
              <BarChartBlock colHead={['Kelas', 'Kehadiran']} rows={(d.attendanceByClass ?? []).map((r: Rec) => ({ label: r.className, value: r.pct }))} /></Card>
            <Card className="lg:col-span-4"><CardHead title="Rata-rata Nilai per Mapel" sub={`Capaian akademik semester ${termLabel(me.activeSemester?.term).toLowerCase()}`} />
              <BarChartBlock unit="" colHead={['Mata Pelajaran', 'Rata-rata']} rows={(d.avgScoreBySubject ?? []).map((r: Rec) => ({ label: r.subject, value: r.avg }))} /></Card>
            <Card className="lg:col-span-3"><CardHead title="Pengingat Tenggat" sub="Jadwal agenda sekolah" right={<Bell className="w-5 h-5 text-on-surface-variant" aria-hidden />} />
              {(d.deadlines ?? []).length === 0 ? <Empty>Tidak ada tenggat.</Empty> : <ul className="space-y-3">{(d.deadlines as Rec[]).map((r, i) => <li key={i} className="bg-surface-container-low rounded-xl p-3"><p className="text-label-lg">{r.title}</p><p className="text-body-sm text-on-surface-variant">{fmtDate(r.dueDate)}</p></li>)}</ul>}</Card>
            <Card className="lg:col-span-12"><CardHead title="Kepatuhan Administrasi Guru" sub="Status kelengkapan dokumen pembelajaran dan penilaian" />
              {(d.compliance ?? []).length === 0 ? <Empty>Belum ada data kepatuhan.</Empty> : (
                <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}>Nama Guru</th><th className={thCls}>Jurnal</th><th className={thCls}>Nilai</th><th className={thCls}>Perangkat Ajar</th></tr></thead>
                  <tbody>{(d.compliance as Rec[]).map((r, i) => (
                    <tr key={i} className="border-t border-surface-container"><td className={tdCls}>{r.teacherName}</td>
                      {['journal', 'scores', 'documents'].map((k) => <td key={k} className={tdCls}><Badge tone={levelTone(r[k])}>{cap(r[k])}</Badge></td>)}</tr>))}</tbody></TableWrap>
              )}</Card>
          </div>
        )}
      </Async>
    </>
  );
}

function Siswa() {
  const q = useGas<Rec>('dashboard.summary', {});
  const me = useMe();
  return (
    <>
      <Header greet="Halo" />
      <Async q={q}>
        {(d) => {
          const a = d.myAttendance ?? {};
          const label = a.pct >= 95 ? 'Sangat Baik' : a.pct >= 85 ? 'Baik' : a.pct >= 75 ? 'Cukup' : 'Perlu Perhatian';
          return (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <Card><CardHead title="Kehadiran Saya" sub="Rekapitulasi semester ini" />
                <p className="text-headline-lg">{fmtPct(a.pct)}</p><Badge tone="green">{label}</Badge>
                <div className="grid grid-cols-4 gap-2 mt-4">{[['Hadir', 'H', a.H], ['Sakit', 'S', a.S], ['Izin', 'I', a.I], ['Alpa', 'A', a.A]].map(([n, k, v]) => (
                  <div key={String(k)} className="bg-surface-container-low rounded-xl p-2 text-center"><p className="text-label-sm text-on-surface-variant">{n}</p><p className="text-label-lg font-semibold">{k} {fmtNum(Number(v ?? 0))}</p></div>))}</div></Card>
              <Card><CardHead title="Nilai Saya" sub="Rata-rata mata pelajaran" />
                <BarChartBlock unit="" colHead={['Mapel', 'Nilai']} rows={(d.myScores ?? []).map((r: Rec) => ({ label: r.subject, value: r.finalScore }))} /></Card>
              <Card><CardHead title="Jadwal Hari Ini" sub="Mata pelajaran aktif" />
                {(d.todaySchedule ?? []).length === 0 ? <Empty>Tidak ada jadwal hari ini.</Empty> : <ul className="space-y-3">{(d.todaySchedule as Rec[]).map((s, i) => (
                  <li key={i} className="bg-surface-container-low rounded-xl p-3"><p className="text-label-lg">{hhmm(s.startTime)} · {s.subjectName ?? s.subject}{s.teacherName ? ` · ${s.teacherName}` : ''}</p><p className="text-body-sm text-on-surface-variant">{s.room}</p></li>))}</ul>}</Card>
              <p className="sr-only">{me.profile.fullName}</p>
            </div>
          );
        }}
      </Async>
    </>
  );
}

export default function Dashboard() {
  const k = kindOf(useMe());
  return k === 'siswa' ? <Siswa /> : k === 'admin' || k === 'ks' ? <Pimpinan /> : <Guru />;
}
