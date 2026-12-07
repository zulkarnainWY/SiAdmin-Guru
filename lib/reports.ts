export interface ReportType { key: string; label: string; desc: string; roles: ('admin' | 'ks' | 'guru' | 'wk' | 'siswa')[]; landscape?: boolean }
export const REPORTS: ReportType[] = [
  { key: 'jurnal', label: 'Jurnal Mengajar', desc: 'Rekap jurnal pembelajaran per kelas dan mata pelajaran.', roles: ['guru', 'wk', 'ks', 'admin'] },
  { key: 'presensi', label: 'Rekap Presensi', desc: 'Rekap kehadiran siswa per kelas dan periode.', roles: ['guru', 'wk', 'ks', 'admin'] },
  { key: 'buku_nilai', label: 'Buku Nilai', desc: 'Rekap nilai siswa per kategori dan nilai akhir.', roles: ['guru', 'wk', 'ks', 'admin'], landscape: true },
  { key: 'analisis_tp', label: 'Analisis Ketuntasan TP', desc: 'Persentase ketuntasan per tujuan pembelajaran.', roles: ['guru', 'wk', 'ks', 'admin'] },
  { key: 'catatan_sikap', label: 'Catatan Sikap', desc: 'Rekap catatan sikap siswa.', roles: ['guru', 'wk', 'ks'] },
  { key: 'rekap_perangkat', label: 'Rekap Kelengkapan Perangkat Ajar', desc: 'Kelengkapan dokumen perangkat ajar per guru.', roles: ['ks', 'admin'] },
  { key: 'rekap_kepatuhan', label: 'Rekap Kepatuhan Administrasi Guru', desc: 'Kepatuhan pengisian jurnal, nilai, dan dokumen.', roles: ['ks', 'admin'] },
  { key: 'presensi_siswa', label: 'Rekap Presensi Saya', desc: 'Rekap kehadiran Anda pada semester ini.', roles: ['siswa'] },
  { key: 'nilai_siswa', label: 'Nilai Saya', desc: 'Rekap nilai akhir Anda per mata pelajaran.', roles: ['siswa'] },
];
