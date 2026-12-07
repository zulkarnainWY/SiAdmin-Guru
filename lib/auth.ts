// Pengubah username -> alamat internal Supabase Auth (PRD 4.6). Pengguna tidak pernah melihat alamat ini.
export const USERNAME_RE = /^[a-z0-9]{4,30}$/;

export function usernameToEmail(username: string): string {
  const domain = process.env.NEXT_PUBLIC_AUTH_EMAIL_DOMAIN;
  if (!domain) throw new Error('NEXT_PUBLIC_AUTH_EMAIL_DOMAIN belum diisi.');
  return `${username.trim().toLowerCase()}@${domain}`;
}

/** Mengembalikan pesan galat, atau null bila valid. Form login hanya menerima username. */
export function checkUsername(raw: string): string | null {
  const u = raw.trim();
  if (u.includes('@')) return 'Masukkan username, bukan email.';
  if (!USERNAME_RE.test(u.toLowerCase())) return 'Username hanya huruf dan angka, 4–30 karakter.';
  return null;
}

export function passwordStrength(p: string): { level: 0 | 1 | 2 | 3; label: string } {
  if (!p) return { level: 0, label: '' };
  let score = 0;
  if (p.length >= 10) score++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++;
  if (/\d/.test(p) && (/[^A-Za-z0-9]/.test(p) || p.length >= 14)) score++;
  if (p.length < 10) return { level: 1, label: 'Lemah' };
  return score >= 3 ? { level: 3, label: 'Kuat' } : score === 2 ? { level: 2, label: 'Sedang' } : { level: 1, label: 'Lemah' };
}
