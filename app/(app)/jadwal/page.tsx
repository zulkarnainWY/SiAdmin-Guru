'use client';
import { CalendarDays } from 'lucide-react';
import { useGas, useMe } from '@/lib/hooks';
import { termLabel } from '@/lib/format';
import ScheduleGrid from '@/components/ScheduleGrid';
import { Async, Card, Chip, PageHead } from '@/components/ui';
import type { ScheduleRow } from '@/lib/types';

export default function Jadwal() {
  const me = useMe();
  const q = useGas<{ items: ScheduleRow[] }>('schedule.list', {});
  return (
    <>
      <PageHead title="Jadwal Mengajar" badge={me.activeYear && <Chip icon={<CalendarDays className="w-4 h-4" />}>Semester {termLabel(me.activeSemester?.term)} {me.activeYear.name}</Chip>} />
      <Card><Async q={q} isEmpty={(d) => d.items.length === 0} empty="Belum ada jadwal.">{(d) => <ScheduleGrid items={d.items} showTeacher={me.profile.role === 'siswa'} />}</Async></Card>
    </>
  );
}
