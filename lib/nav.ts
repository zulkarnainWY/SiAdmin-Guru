import type { Me } from './types';

export type Kind = 'admin' | 'ks' | 'guru' | 'wk' | 'siswa';
export const kindOf = (m: Me): Kind =>
  m.profile.role === 'admin' ? 'admin' : m.profile.role === 'kepala_sekolah' ? 'ks' : m.profile.role === 'siswa' ? 'siswa' : m.isHomeroom ? 'wk' : 'guru';
export const isTeacher = (k: Kind) => k === 'guru' || k === 'wk';
export const canRead = (k: Kind) => k !== 'siswa';

export interface NavItem { href: string; label: string; show: (k: Kind) => boolean }
export interface NavGroup { key: string; label: string; icon: string; items: NavItem[]; show: (k: Kind) => boolean }

const staff = (k: Kind) => k !== 'siswa';
export const GROUPS: NavGroup[] = [
  { key: 'dash', label: 'Dashboard', icon: 'grid', show: () => true, items: [{ href: '/', label: 'Dashboard', show: () => true }] },
  {
    key: 'belajar', label: 'Pembelajaran', icon: 'book', show: staff, items: [
      { href: '/jadwal', label: 'Jadwal Mengajar', show: staff },
      { href: '/kalender', label: 'Kalender Akademik', show: staff },
      { href: '/perangkat-ajar', label: 'Perangkat Ajar', show: staff },
      { href: '/tujuan-pembelajaran', label: 'Tujuan Pembelajaran', show: isTeacher },
      { href: '/jurnal', label: 'Jurnal Mengajar', show: staff },
      { href: '/presensi/rekap', label: 'Rekap Presensi', show: staff },
      { href: '/catatan-sikap', label: 'Catatan Sikap', show: staff },
      { href: '/wali-kelas', label: 'Kelas Perwalian', show: (k) => k === 'wk' },
    ],
  },
  {
    key: 'asesmen', label: 'Asesmen', icon: 'clipboard', show: staff, items: [
      { href: '/bank-soal', label: 'Bank Soal', show: staff },
      { href: '/kisi-kisi', label: 'Kisi-kisi', show: staff },
      { href: '/penilaian', label: 'Penilaian', show: isTeacher },
      { href: '/buku-nilai', label: 'Buku Nilai', show: staff },
      { href: '/analisis', label: 'Analisis', show: staff },
    ],
  },
  { key: 'laporan', label: 'Laporan', icon: 'chart', show: () => true, items: [{ href: '/laporan', label: 'Laporan', show: () => true }] },
  {
    key: 'admin', label: 'Administrasi', icon: 'folder', show: staff, items: [
      { href: '/admin/pengguna', label: 'Manajemen Pengguna', show: (k) => k === 'admin' },
      { href: '/admin/data-induk', label: 'Data Induk', show: (k) => k === 'admin' },
      { href: '/admin/naik-kelas', label: 'Naik Kelas', show: (k) => k === 'admin' || k === 'ks' },
      { href: '/admin/arsip', label: 'Arsip Tahun Ajaran', show: staff },
      { href: '/admin/audit', label: 'Log Audit', show: (k) => k === 'admin' },
      { href: '/admin/pengaturan', label: 'Pengaturan', show: (k) => k === 'admin' },
    ],
  },
];
export const STUDENT_RAIL = [
  { href: '/', label: 'Dashboard', icon: 'grid' }, { href: '/jadwal', label: 'Jadwal', icon: 'clock' },
  { href: '/kalender', label: 'Kalender', icon: 'calendar' }, { href: '/siswa-saya', label: 'Siswa Saya', icon: 'user' },
];
export function bottomItems(k: Kind): { href: string; label: string; icon: string }[] {
  if (k === 'siswa') return [{ href: '/', label: 'Beranda', icon: 'home' }, { href: '/jadwal', label: 'Jadwal', icon: 'clock' }, { href: '/kalender', label: 'Kalender', icon: 'calendar' }, { href: '/siswa-saya', label: 'Nilai', icon: 'user' }];
  if (isTeacher(k)) return [{ href: '/', label: 'Beranda', icon: 'home' }, { href: '/jadwal', label: 'Jadwal', icon: 'clock' }, { href: '/jurnal', label: 'Jurnal', icon: 'pen' }, { href: '/buku-nilai', label: 'Nilai', icon: 'chart' }];
  if (k === 'admin') return [{ href: '/', label: 'Beranda', icon: 'home' }, { href: '/admin/pengguna', label: 'Pengguna', icon: 'user' }, { href: '/admin/data-induk', label: 'Data Induk', icon: 'folder' }, { href: '/laporan', label: 'Laporan', icon: 'chart' }];
  return [{ href: '/', label: 'Beranda', icon: 'home' }, { href: '/jadwal', label: 'Jadwal', icon: 'clock' }, { href: '/buku-nilai', label: 'Nilai', icon: 'chart' }, { href: '/laporan', label: 'Laporan', icon: 'chart' }];
}
