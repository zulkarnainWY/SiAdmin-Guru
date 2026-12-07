'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BarChart3, BookOpen, Calendar, ClipboardList, Clock, FolderKanban, GraduationCap, Home, LayoutGrid, Menu, PenLine, User, X } from 'lucide-react';
import { useMe } from '@/lib/hooks';
import { getSupabase } from '@/lib/supabase';
import { GROUPS, STUDENT_RAIL, bottomItems, kindOf, type Kind, type NavGroup } from '@/lib/nav';
import { ROLE_LABEL, termLabel, firstName } from '@/lib/format';
import { Btn, Chip, cx } from './ui';

const ICONS: Record<string, ReactNode> = {
  grid: <LayoutGrid className="w-5 h-5" />, book: <BookOpen className="w-5 h-5" />, clipboard: <ClipboardList className="w-5 h-5" />,
  chart: <BarChart3 className="w-5 h-5" />, folder: <FolderKanban className="w-5 h-5" />, clock: <Clock className="w-5 h-5" />,
  calendar: <Calendar className="w-5 h-5" />, user: <User className="w-5 h-5" />, home: <Home className="w-5 h-5" />, pen: <PenLine className="w-5 h-5" />,
};
const isActive = (p: string, href: string) => (href === '/' ? p === '/' : p === href || p.startsWith(href + '/'));

function GroupMenu({ g, kind, path, side }: { g: NavGroup; kind: Kind; path: string; side: 'bottom' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const items = g.items.filter((i) => i.show(kind));
  const active = items.some((i) => isActive(path, i.href));
  useEffect(() => {
    if (!open) return;
    const c = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', c); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', c); document.removeEventListener('keydown', k); };
  }, [open]);
  useEffect(() => setOpen(false), [path]);
  const single = items.length === 1;
  const btnCls = side === 'bottom'
    ? cx('px-4 py-1.5 rounded-full text-label-lg transition-all', active ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm' : 'text-on-surface-variant hover:text-on-surface')
    : cx('w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-95', active ? 'bg-primary-container text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-low');
  const inner = side === 'bottom' ? g.label : ICONS[g.icon];
  return (
    <div ref={ref} className="relative">
      {single ? (
        <Link href={items[0].href} className={btnCls} title={g.label} aria-label={g.label} aria-current={active ? 'page' : undefined}>{inner}</Link>
      ) : (
        <button type="button" className={btnCls} title={g.label} aria-label={g.label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{inner}</button>
      )}
      {open && !single && (
        <div role="menu" className={cx('absolute z-40 min-w-[220px] bg-surface-container-lowest rounded-2xl shadow-card p-2', side === 'bottom' ? 'top-full mt-2 left-0' : 'left-full ml-3 top-0')}>
          {items.map((i) => (
            <Link key={i.href} role="menuitem" href={i.href} className={cx('block px-3 py-2 rounded-xl text-label-lg', isActive(path, i.href) ? 'bg-primary-fixed text-on-primary-fixed-variant' : 'text-on-surface hover:bg-surface-container-low')}>{i.label}</Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  const me = useMe();
  const path = usePathname();
  const router = useRouter();
  const kind = kindOf(me);
  const [sheet, setSheet] = useState(false);
  useEffect(() => setSheet(false), [path]);
  const groups = GROUPS.filter((g) => g.show(kind) && g.items.some((i) => i.show(kind)));
  const topGroups = kind === 'siswa' ? groups.filter((g) => g.key === 'dash' || g.key === 'laporan') : groups;
  const roleLabel = ROLE_LABEL[me.profile.role];
  const logout = async () => { await getSupabase().auth.signOut(); router.replace('/login'); };
  const yearChip = me.activeYear ? `${me.activeYear.name}${me.activeSemester ? ` · ${termLabel(me.activeSemester.term)}` : ''}` : '';

  return (
    <div className="min-h-screen bg-surface text-on-surface print:bg-white">
      <header className="sticky top-0 z-30 bg-surface-container-lowest shadow-sm print:hidden">
        <div className="flex justify-between items-center w-full px-4 md:px-8 max-w-7xl mx-auto h-16">
          <Link href="/" className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-primary-container flex items-center justify-center text-on-primary"><GraduationCap className="w-5 h-5" /></span>
            <span className="text-title-md font-bold tracking-tight hidden sm:inline">SiAdmin Guru</span>
          </Link>
          <nav aria-label="Menu utama" className="hidden md:flex items-center gap-1 bg-surface-container-low p-1 rounded-full">
            {topGroups.map((g) => <GroupMenu key={g.key} g={g} kind={kind} path={path} side="bottom" />)}
          </nav>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 bg-surface-container-low pl-3 pr-3.5 py-1.5 rounded-full">
              <span className="text-label-md hidden sm:inline">{me.profile.fullName} · {roleLabel}</span>
              <span className="text-label-md sm:hidden">{firstName(me.profile.fullName)}</span>
            </div>
            <Btn small variant="soft" onClick={logout}>Logout</Btn>
          </div>
        </div>
      </header>
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 flex gap-6 pb-24 md:pb-6 print:p-0 print:block">
        <aside aria-label="Pintasan" className="hidden md:flex flex-col items-center gap-3 bg-surface-container-lowest rounded-[24px] p-2.5 shadow-bento h-fit sticky top-24 print:hidden">
          {kind === 'siswa'
            ? STUDENT_RAIL.map((r) => (
              <Link key={r.href} href={r.href} title={r.label} aria-label={r.label} className={cx('w-10 h-10 rounded-full flex items-center justify-center', isActive(path, r.href) ? 'bg-primary-container text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-low')}>{ICONS[r.icon]}</Link>
            ))
            : groups.map((g) => <GroupMenu key={g.key} g={g} kind={kind} path={path} side="right" />)}
        </aside>
        <main className="flex-1 min-w-0">
          {yearChip && <div className="md:hidden mb-3"><Chip>{yearChip}</Chip></div>}
          {children}
        </main>
      </div>
      <nav aria-label="Navigasi bawah" className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-container-lowest border-t border-surface-container grid grid-cols-5 print:hidden">
        {bottomItems(kind).map((b) => (
          <Link key={b.href} href={b.href} className={cx('flex flex-col items-center gap-0.5 py-2 text-label-sm', isActive(path, b.href) ? 'text-primary font-semibold' : 'text-on-surface-variant')}>{ICONS[b.icon]}{b.label}</Link>
        ))}
        <button type="button" onClick={() => setSheet(true)} className="flex flex-col items-center gap-0.5 py-2 text-label-sm text-on-surface-variant"><Menu className="w-5 h-5" />Menu</button>
      </nav>
      {sheet && (
        <div className="md:hidden fixed inset-0 z-50 bg-surface overflow-y-auto p-4 print:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="flex justify-between items-center mb-4"><span className="text-title-md font-bold">Menu</span><button type="button" aria-label="Tutup menu" onClick={() => setSheet(false)} className="w-10 h-10 flex items-center justify-center"><X className="w-6 h-6" /></button></div>
          {(kind === 'siswa' ? [{ key: 's', label: 'Menu', items: STUDENT_RAIL.map((r) => ({ href: r.href, label: r.label })).concat([{ href: '/laporan', label: 'Laporan' }]) }] : groups.map((g) => ({ key: g.key, label: g.label, items: g.items.filter((i) => i.show(kind)) }))).map((g) => (
            <div key={g.key} className="mb-4"><p className="text-label-md text-on-surface-variant mb-1.5">{g.label}</p>
              <div className="bg-surface-container-lowest rounded-2xl p-1.5">{g.items.map((i) => <Link key={i.href} href={i.href} className="block px-3 py-3 rounded-xl text-body-md hover:bg-surface-container-low">{i.label}</Link>)}</div></div>
          ))}
          <Btn variant="soft" className="w-full" onClick={logout}>Logout</Btn>
        </div>
      )}
    </div>
  );
}
