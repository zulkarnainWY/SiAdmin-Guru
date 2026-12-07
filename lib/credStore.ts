// Kata sandi sementara hanya disimpan di MEMORI (hilang saat halaman dimuat ulang).
// Tidak pernah ditulis ke localStorage/sessionStorage dan tidak dicatat ke console.
export interface Cred { name: string; username: string; tempPassword: string }
const store = new Map<string, Cred>();
export const credStore = {
  put(c: Cred) { store.set(c.username, c); },
  all(): Cred[] { return Array.from(store.values()); },
  get(u: string) { return store.get(u); },
  clear() { store.clear(); },
};
// Cache kecil untuk meneruskan data baris ke halaman editor (hindari action get yang tidak ada di kontrak).
const rows = new Map<string, any>();
export const rowCache = { set(k: string, v: any) { rows.set(k, v); }, get(k: string) { return rows.get(k); } };
