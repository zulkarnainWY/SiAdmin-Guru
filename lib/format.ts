const TZ = 'Asia/Jakarta';
export function parseDate(s: string | Date | null | undefined): Date | null {
  if (!s) return null;
  if (s instanceof Date) return s;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(s);
}
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function todayYmd(): string {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
  return p; // YYYY-MM-DD
}
const fmt = (o: Intl.DateTimeFormatOptions) => (s: string | Date | null | undefined) => {
  const d = parseDate(s); if (!d || isNaN(d.getTime())) return '–';
  const dateOnly = typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  return new Intl.DateTimeFormat('id-ID', dateOnly ? o : { ...o, timeZone: TZ }).format(d);
};
export const fmtDate = fmt({ day: '2-digit', month: 'short', year: 'numeric' });
export const fmtDateLong = fmt({ weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
export const fmtMonthYear = fmt({ month: 'long', year: 'numeric' });
export const fmtDateTime = (s: string | null | undefined) => {
  if (!s) return '–';
  const d = new Date(s); if (isNaN(d.getTime())) return '–';
  const date = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: TZ }).format(d);
  const time = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ }).format(d).replace('.', ':');
  return `${date} ${time}`;
};
export const hhmm = (t?: string | null) => (t ? t.slice(0, 5) : '');
export function fmtNum(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined || isNaN(n)) return '–';
  return new Intl.NumberFormat('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}
export const fmtPct = (n: number | null | undefined, digits = 1) => (n === null || n === undefined ? '–' : `${fmtNum(n, digits)}%`);
export function fmtBytes(b?: number | null): string {
  if (!b && b !== 0) return '';
  if (b >= 1048576) return `${fmtNum(b / 1048576, 1)} MB`;
  return `${fmtNum(Math.max(1, Math.round(b / 1024)))} KB`;
}
export const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const termLabel = (t?: number | null) => (t === 1 ? 'Ganjil' : t === 2 ? 'Genap' : '');
export const roman = (n: number) => ['', '', '', '', '', '', '', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n] ?? String(n);
export const faseOf = (g: number) => (g <= 6 ? (g <= 2 ? 'A' : g <= 4 ? 'B' : 'C') : g <= 9 ? 'D' : g === 10 ? 'E' : 'F');
export const ROLE_LABEL: Record<string, string> = { admin: 'Admin', kepala_sekolah: 'Kepala Sekolah', guru: 'Guru', siswa: 'Siswa' };
export const firstName = (full: string) => full.replace(/^(Dr\.|Drs\.|Ir\.)\s*/i, '').split(/[ ,]/)[0] || full;
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function b64ToBlob(b64: string, mime: string): Blob {
  const bin = atob(b64); const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime || 'application/octet-stream' });
}
export function fileToBase64(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] ?? '');
    r.onerror = () => rej(new Error('Gagal membaca berkas.'));
    r.readAsDataURL(file);
  });
}
/** CSV sederhana (koma atau titik koma, tanda kutip ganda). */
export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/)[0] ?? '';
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = []; let cur: string[] = []; let f = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === sep) { cur.push(f); f = ''; }
    else if (c === '\n') { cur.push(f.replace(/\r$/, '')); rows.push(cur); cur = []; f = ''; }
    else f += c;
  }
  if (f || cur.length) { cur.push(f.replace(/\r$/, '')); rows.push(cur); }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((r) => r.map((v) => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
}
export function downloadCsv(name: string, rows: (string | number | null | undefined)[][]) {
  downloadBlob(name, new Blob(['\uFEFF' + toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
}
export async function downloadXlsx(name: string, sheets: { name: string; rows: (string | number | null | undefined)[][] }[]) {
  const XLSX = await import('xlsx'); // hanya menulis berkas, tidak mem-parsing berkas pengguna
  const wb = XLSX.utils.book_new();
  for (const s of sheets) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.rows), s.name.slice(0, 31));
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  downloadBlob(name, new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}
