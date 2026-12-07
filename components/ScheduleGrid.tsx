'use client';
import { DAYS, hhmm } from '@/lib/format';
import { TableWrap, cx, thCls } from './ui';
import type { ScheduleRow } from '@/lib/types';

export const todayDow = () => { const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' })).getDay(); return d === 0 ? 7 : d; };

export default function ScheduleGrid({ items, showTeacher }: { items: ScheduleRow[]; showTeacher?: boolean }) {
  const slots = Array.from(new Set(items.map((s) => `${hhmm(s.startTime)}-${hhmm(s.endTime)}`))).sort();
  const dow = todayDow();
  return (
    <TableWrap>
      <thead><tr className="bg-surface-container-low"><th className={thCls}>Waktu</th>
        {DAYS.map((d, i) => <th key={d} className={cx(thCls, dow === i + 1 && 'text-primary')}>{d}{dow === i + 1 && <span className="ml-1 text-label-sm bg-primary-fixed text-on-primary-fixed-variant rounded-full px-1.5">Hari ini</span>}</th>)}</tr></thead>
      <tbody>{slots.map((s, idx) => (
        <tr key={s} className="border-t border-surface-container align-top">
          <td className="px-4 py-3 whitespace-nowrap"><p className="text-label-lg">Jam {idx + 1}</p><p className="text-body-sm text-on-surface-variant">{s.replace('-', '–')}</p></td>
          {DAYS.map((d, i) => {
            const cell = items.filter((x) => x.dayOfWeek === i + 1 && `${hhmm(x.startTime)}-${hhmm(x.endTime)}` === s);
            return <td key={d} className={cx('px-2 py-2 min-w-[120px]', dow === i + 1 && 'bg-primary-fixed/30')}>
              {cell.map((c) => <div key={c.id} className="bg-primary-fixed text-on-primary-fixed-variant rounded-xl px-2.5 py-1.5 mb-1"><p className="text-label-md font-semibold">{c.subjectCode ?? c.subjectName} · {c.className}</p><p className="text-label-sm opacity-80">{c.room}{showTeacher && c.teacherName ? ` · ${c.teacherName}` : ''}</p></div>)}</td>;
          })}
        </tr>))}</tbody>
    </TableWrap>
  );
}
