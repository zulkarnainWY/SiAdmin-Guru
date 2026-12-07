// SATU-SATUNYA pintu ke backend. Token Supabase dikirim di body (bukan header) dengan Content-Type
// text/plain agar tidak memicu preflight CORS (GAS tidak mendukung OPTIONS).
import { getSupabase } from './supabase';

export type GasErrorCode =
  | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'VALIDATION_ERROR' | 'NOT_FOUND' | 'CONFLICT' | 'LOCKED'
  | 'RATE_LIMITED' | 'QUOTA_EXCEEDED' | 'PASSWORD_CHANGE_REQUIRED' | 'UPSTREAM_ERROR' | 'INTERNAL' | 'NETWORK';

export class GasError extends Error {
  code: GasErrorCode | string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

// Teks dari PRD bagian 8.3. Pesan backend dipakai untuk kode lain (mis. VALIDATION_ERROR, CONFLICT).
const FIXED: Record<string, string> = {
  FORBIDDEN: 'Anda tidak berhak melakukan tindakan ini.',
  NOT_FOUND: 'Data tidak ditemukan atau sudah dihapus.',
  LOCKED: 'Data ini sudah terkunci. Hubungi admin untuk membukanya.',
  RATE_LIMITED: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.',
  QUOTA_EXCEEDED: 'Kuota penyimpanan Anda penuh. Hapus dokumen lama atau gunakan tautan.',
  NETWORK: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
};

function uuid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function toLogin(reason: 'expired' | 'inactive') {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/login')) return;
  window.location.assign(`/login?r=${reason}`);
}

async function post(action: string, payload: Record<string, unknown>, token: string) {
  const url = process.env.NEXT_PUBLIC_GAS_URL;
  if (!url) throw new GasError('INTERNAL', 'NEXT_PUBLIC_GAS_URL belum diisi.');
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token, requestId: uuid(), payload }),
      redirect: 'follow',
      cache: 'no-store',
    });
  } catch {
    throw new GasError('NETWORK', FIXED.NETWORK);
  }
  try {
    return await res.json();
  } catch {
    throw new GasError('NETWORK', FIXED.NETWORK);
  }
}

export async function callGas<T = unknown>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const sb = getSupabase();
  let { data } = await sb.auth.getSession(); // memperbarui token otomatis bila perlu
  let json = await post(action, payload, data.session?.access_token ?? '');

  if (!json?.ok && json?.error?.code === 'UNAUTHENTICATED') {
    // PRD 4.2: coba refresh satu kali, lalu keluar.
    const r = await sb.auth.refreshSession();
    if (r.data.session) json = await post(action, payload, r.data.session.access_token);
    if (!json?.ok && json?.error?.code === 'UNAUTHENTICATED') {
      await sb.auth.signOut();
      toLogin('expired');
      throw new GasError('UNAUTHENTICATED', 'Sesi Anda telah berakhir. Silakan masuk kembali.');
    }
  }
  if (!json?.ok) {
    const code: string = json?.error?.code ?? 'INTERNAL';
    if (code === 'PASSWORD_CHANGE_REQUIRED' && typeof window !== 'undefined' && !window.location.pathname.startsWith('/ganti-sandi')) {
      window.location.assign('/ganti-sandi');
    }
    const msg: string = FIXED[code] ?? json?.error?.message ?? 'Terjadi kesalahan. Silakan coba lagi.';
    throw new GasError(code, msg);
  }
  void data;
  return json.data as T;
}
