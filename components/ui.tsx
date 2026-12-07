'use client';
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import type { UseQueryResult } from '@tanstack/react-query';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export const inputCls = 'w-full h-11 px-3.5 rounded-xl bg-surface-container-low border border-transparent focus:border-primary-container focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary-container/20 text-body-md text-on-surface placeholder:text-outline disabled:opacity-60';
export const textareaCls = inputCls.replace('h-11', 'min-h-[88px] py-2.5');
export const thCls = 'px-4 py-3 text-left text-label-md text-on-surface-variant font-semibold whitespace-nowrap';
export const tdCls = 'px-4 py-3 text-body-md text-on-surface align-middle';

export function Card({ className, children, ...r }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('bg-surface-container-lowest rounded-[24px] shadow-bento p-6', className)} {...r}>{children}</div>;
}
export function CardHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div><h2 className="text-headline-sm text-on-surface">{title}</h2>{sub && <p className="text-body-sm text-on-surface-variant mt-0.5">{sub}</p>}</div>
      {right}
    </div>
  );
}
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'soft' | 'danger' | 'ghost'; loading?: boolean; small?: boolean };
export function Btn({ variant = 'primary', loading, small, className, children, disabled, ...r }: BtnProps) {
  const v = {
    primary: 'bg-primary-container text-on-primary hover:bg-primary',
    soft: 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container',
    danger: 'bg-error text-on-error hover:opacity-90',
    ghost: 'text-primary-container hover:bg-surface-container-low',
  }[variant];
  return (
    <button type="button" disabled={disabled || loading}
      className={cx('inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed', small ? 'px-3.5 py-1.5 text-label-md' : 'px-5 py-2.5 text-label-lg', v, className)} {...r}>
      {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}{children}
    </button>
  );
}
export function IconBtn({ label, children, className, ...r }: { label: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label={label} title={label} className={cx('w-9 h-9 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low disabled:opacity-50', className)} {...r}>{children}</button>;
}
export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string | null; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-label-lg text-on-surface">{label}</label>
      {children}
      {hint && !error && <p className="text-body-sm text-on-surface-variant">{hint}</p>}
      {error && <p className="text-body-sm text-error" role="alert">{error}</p>}
    </div>
  );
}
const BADGE = {
  green: 'bg-primary-fixed text-on-primary-fixed-variant', amber: 'bg-[#FEF3C7] text-[#B45309]', red: 'bg-error-container text-on-error-container',
  blue: 'bg-[#E0F2FE] text-[#0369A1]', gray: 'bg-surface-container text-on-surface-variant',
};
export function Badge({ tone = 'gray', children }: { tone?: keyof typeof BADGE; children: ReactNode }) {
  return <span className={cx('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-label-md font-semibold', BADGE[tone])}>{children}</span>;
}
export function Chip({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 bg-surface-container-low text-on-surface-variant px-3 py-1 rounded-full text-label-md">{icon}{children}</span>;
}
export function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { v: T; l: string }[]; label?: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex items-center gap-1 bg-surface-container-low p-1 rounded-full max-w-full overflow-x-auto">
      {options.map((o) => (
        <button key={o.v} role="tab" aria-selected={value === o.v} type="button" onClick={() => onChange(o.v)}
          className={cx('px-4 py-1.5 rounded-full text-label-lg whitespace-nowrap transition-all', value === o.v ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm' : 'text-on-surface-variant hover:text-on-surface')}>{o.l}</button>
      ))}
    </div>
  );
}
export function PageHead({ title, sub, right, badge }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; badge?: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6 print:hidden">
      <div>
        <div className="flex items-center gap-3 flex-wrap"><h1 className="text-headline-lg-mobile md:text-headline-lg text-on-surface">{title}</h1>{badge}</div>
        {sub && <p className="text-body-md text-on-surface-variant mt-1">{sub}</p>}
      </div>
      {right && <div className="flex items-center gap-2 flex-wrap">{right}</div>}
    </div>
  );
}
export function Spinner({ label = 'Memuat…' }: { label?: string }) {
  return <div className="flex items-center justify-center gap-2 py-10 text-on-surface-variant" role="status"><Loader2 className="w-5 h-5 animate-spin" aria-hidden /><span className="text-body-md">{label}</span></div>;
}
export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center gap-3 bg-error-container text-on-error-container rounded-xl px-4 py-3" role="alert">
      <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden /><p className="text-body-md flex-1">{message}</p>
      {onRetry && <Btn small variant="soft" onClick={onRetry}>Coba lagi</Btn>}
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) { return <div className="py-10 text-center text-body-md text-on-surface-variant">{children}</div>; }
export function Notice({ tone = 'amber', children }: { tone?: 'amber' | 'blue' | 'red' | 'green'; children: ReactNode }) {
  const t = { amber: 'bg-[#FEF3C7] text-[#92400E]', blue: 'bg-[#E0F2FE] text-[#075985]', red: 'bg-error-container text-on-error-container', green: 'bg-primary-fixed text-on-primary-fixed-variant' }[tone];
  return <div className={cx('rounded-xl px-4 py-3 text-body-md', t)} role={tone === 'red' ? 'alert' : undefined}>{children}</div>;
}
/** Menangani loading / error / kosong / sukses dari useGas. */
export function Async<T>({ q, isEmpty, empty, children }: { q: UseQueryResult<T, Error>; isEmpty?: (d: T) => boolean; empty?: ReactNode; children: (d: T) => ReactNode }) {
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <ErrorBox message={q.error.message} onRetry={() => q.refetch()} />;
  if (q.data === undefined) return null;
  if (isEmpty?.(q.data)) return <Empty>{empty ?? 'Data tidak ditemukan atau sudah dihapus.'}</Empty>;
  return <>{children(q.data)}</>;
}
export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto"><table className="w-full border-collapse">{children}</table></div>;
}
export function Pager({ page, pageSize, total, onPage, unit = 'data' }: { page: number; pageSize: number; total: number; onPage: (p: number) => void; unit?: string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const nums: (number | '…')[] = [];
  for (let i = 1; i <= pages; i++) if (i <= 3 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 print:hidden">
      <p className="text-body-sm text-on-surface-variant">Menampilkan {from}–{to} dari {total} {unit}</p>
      <div className="flex items-center gap-1">
        <IconBtn label="Halaman sebelumnya" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="w-4 h-4" /></IconBtn>
        {nums.map((n, i) => n === '…' ? <span key={i} className="px-1 text-on-surface-variant">…</span> : (
          <button key={i} type="button" onClick={() => onPage(n)} aria-current={n === page ? 'page' : undefined}
            className={cx('w-9 h-9 rounded-full text-label-lg', n === page ? 'bg-primary-container text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-low')}>{n}</button>
        ))}
        <IconBtn label="Halaman berikutnya" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight className="w-4 h-4" /></IconBtn>
      </div>
    </div>
  );
}
export function Modal({ title, sub, onClose, children, wide, footer }: { title: string; sub?: string; onClose: () => void; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('keydown', k); prev?.focus(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4 print:hidden" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={cx('bg-surface-container-lowest w-full rounded-t-[24px] sm:rounded-[24px] shadow-card max-h-[92vh] flex flex-col outline-none', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-3">
          <div><h2 className="text-headline-sm text-on-surface">{title}</h2>{sub && <p className="text-body-md text-on-surface-variant mt-0.5">{sub}</p>}</div>
          <IconBtn label="Tutup" onClick={onClose}><X className="w-5 h-5" /></IconBtn>
        </div>
        <div className="px-6 pb-4 overflow-y-auto space-y-4">{children}</div>
        {footer && <div className="px-6 py-4 flex justify-end gap-2 border-t border-surface-container">{footer}</div>}
      </div>
    </div>
  );
}
export function Confirm({ title, text, confirmLabel = 'Hapus', onConfirm, onClose, busy }: { title: string; text: string; confirmLabel?: string; onConfirm: () => void; onClose: () => void; busy?: boolean }) {
  return (
    <Modal title={title} onClose={onClose} footer={<><Btn variant="soft" onClick={onClose}>Batal</Btn><Btn variant="danger" loading={busy} onClick={onConfirm}>{confirmLabel}</Btn></>}>
      <p className="text-body-md text-on-surface-variant">{text}</p>
    </Modal>
  );
}
export const delText = (name: string) => `Hapus ${name}? Tindakan ini tidak dapat dibatalkan.`;

/** Bar horizontal sederhana + tombol "Lihat tabel" (alternatif teks, PRD 9.6). */
export function BarChartBlock({ rows, unit = '%', max = 100, colHead = ['Item', 'Nilai'], threshold }: { rows: { label: string; value: number | null; note?: string }[]; unit?: string; max?: number; colHead?: [string, string]; threshold?: number }) {
  const [tbl, setTbl] = useState(false);
  return (
    <div>
      <div className="flex justify-end mb-2"><Btn small variant="soft" onClick={() => setTbl((v) => !v)}>{tbl ? 'Lihat grafik' : 'Lihat tabel'}</Btn></div>
      {tbl ? (
        <TableWrap><thead><tr className="bg-surface-container-low"><th className={thCls}>{colHead[0]}</th><th className={thCls}>{colHead[1]}</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.label} className="border-t border-surface-container"><td className={tdCls}>{r.label}</td><td className={tdCls}>{r.value === null ? 'belum ada data' : `${r.value}${unit}`}</td></tr>)}</tbody></TableWrap>
      ) : (
        <div className="space-y-3 relative">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center gap-3">
              <span className="w-28 shrink-0 text-body-sm text-on-surface-variant truncate" title={r.label}>{r.label}</span>
              <div className="flex-1 h-5 bg-surface-container-low rounded-full overflow-hidden relative">
                {r.value !== null && <div className="h-full bg-primary-container rounded-full" style={{ width: `${Math.min(100, (r.value / max) * 100)}%` }} />}
                {threshold !== undefined && <div className="absolute top-0 bottom-0 w-px bg-error" style={{ left: `${(threshold / max) * 100}%` }} aria-hidden />}
              </div>
              <span className="w-24 text-right text-label-lg text-on-surface">{r.value === null ? <em className="text-on-surface-variant font-normal">belum ada data</em> : `${r.value}${unit}`}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export function FilterChips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; l: string }[] }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}
          className={cx('px-3.5 py-1.5 rounded-full text-label-md font-semibold', value === o.v ? 'bg-primary-container text-on-primary' : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container')}>{o.l}</button>
      ))}
    </div>
  );
}
export function Select({ value, onChange, children, className, ...r }: { value: string; onChange: (v: string) => void; children: ReactNode; className?: string } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'>) {
  return <select value={value} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, 'pr-8', className)} {...r}>{children}</select>;
}
