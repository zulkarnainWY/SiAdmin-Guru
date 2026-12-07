'use client';
import { Suspense, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';
import { getSupabase } from '@/lib/supabase';
import { checkUsername, usernameToEmail } from '@/lib/auth';
import { callGas } from '@/lib/gas';
import type { Me } from '@/lib/types';
import { Btn, Field, inputCls, Notice } from '@/components/ui';

function Brand() {
  return (
    <div className="flex items-center gap-3 mb-8">
      <span className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center"><GraduationCap className="w-5 h-5" /></span>
      <span className="text-title-md font-bold">SiAdmin Guru</span>
    </div>
  );
}
function Otp({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const set = (i: number, ch: string) => {
    const arr = value.padEnd(6, ' ').split(''); arr[i] = ch || ' ';
    onChange(arr.join('').replace(/\s+$/, '').replace(/ /g, ''));
    if (ch && i < 5) refs.current[i + 1]?.focus();
  };
  return (
    <div className="flex justify-between gap-2" onPaste={(e) => { const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6); if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, 5)]?.focus(); } }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} inputMode="numeric" maxLength={1} autoComplete="one-time-code" aria-label={`Digit ${i + 1}`}
          value={value[i] ?? ''} onChange={(e) => set(i, e.target.value.replace(/\D/g, '').slice(-1))}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !value[i] && i > 0) refs.current[i - 1]?.focus(); }}
          className="w-12 h-14 text-center text-headline-sm rounded-xl bg-surface-container-low border border-transparent focus:border-primary-container focus:outline-none" />
      ))}
    </div>
  );
}

function LoginInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const reason = sp.get('r');
  const [step, setStep] = useState<'cred' | 'mfa' | 'enroll'>('cred');
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [show, setShow] = useState(false);
  const [code, setCode] = useState(''); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const [factorId, setFactorId] = useState(''); const [qr, setQr] = useState(''); const [secret, setSecret] = useState('');

  const finish = async () => {
    const sb = getSupabase();
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
      const f = await sb.auth.mfa.listFactors();
      setFactorId(f.data?.totp?.[0]?.id ?? ''); setCode(''); setStep('mfa'); return;
    }
    let me: Me;
    try { me = await callGas<Me>('auth.me'); }
    catch (e) {
      await sb.auth.signOut();
      const c = (e as { code?: string }).code;
      setErr(c === 'FORBIDDEN' || c === 'NOT_FOUND' ? 'Akun Anda tidak aktif. Hubungi admin sekolah.' : (e as Error).message);
      setStep('cred'); return;
    }
    if (me.profile.role === 'admin' && aal?.currentLevel !== 'aal2') { // MFA wajib untuk admin: daftarkan TOTP
      const en = await sb.auth.mfa.enroll({ factorType: 'totp' });
      if (en.error || !en.data) { setErr('Tidak dapat menyiapkan verifikasi dua langkah. Coba lagi.'); return; }
      setFactorId(en.data.id); setQr(en.data.totp.qr_code); setSecret(en.data.totp.secret); setCode(''); setStep('enroll'); return;
    }
    router.replace(me.mustChangePassword ? '/ganti-sandi' : '/');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    const bad = checkUsername(u); if (bad) { setErr(bad); return; }
    if (!p) { setErr('Masukkan kata sandi.'); return; }
    setBusy(true);
    try {
      const { error } = await getSupabase().auth.signInWithPassword({ email: usernameToEmail(u), password: p });
      if (error) { setErr('Username atau kata sandi salah.'); return; } // pesan generik
      setP('');
      await finish();
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  const verify = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (code.length !== 6) { setErr('Kode tidak valid atau kedaluwarsa.'); return; }
    setBusy(true);
    try {
      const r = await getSupabase().auth.mfa.challengeAndVerify({ factorId, code });
      if (r.error) { setErr('Kode tidak valid atau kedaluwarsa.'); setCode(''); return; }
      await finish();
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  const back = async () => { await getSupabase().auth.signOut(); setStep('cred'); setErr(null); setCode(''); };

  return (
    <main className="min-h-screen bg-surface-container-low flex items-center justify-center p-6">
      <section className="w-full max-w-[440px] bg-surface-container-lowest rounded-[24px] p-10 shadow-card" aria-labelledby="h">
        <Brand />
        {step === 'cred' && (
          <form onSubmit={submit} className="space-y-5" noValidate>
            <div><h1 id="h" className="text-headline-md">Masuk</h1><p className="text-body-md text-on-surface-variant mt-1">Gunakan username dan kata sandi dari admin sekolah</p></div>
            {reason === 'expired' && <Notice tone="amber">Sesi Anda telah berakhir. Silakan masuk kembali.</Notice>}
            {reason === 'inactive' && <Notice tone="red">Akun Anda tidak aktif. Hubungi admin sekolah.</Notice>}
            {err && <Notice tone="red">{err}</Notice>}
            <Field label="Username" htmlFor="u"><input id="u" className={inputCls} value={u} onChange={(e) => setU(e.target.value)} placeholder="mis. rinawulandari atau 0051234567" autoComplete="username" autoCapitalize="none" autoCorrect="off" /></Field>
            <Field label="Kata sandi" htmlFor="p">
              <div className="relative">
                <input id="p" type={show ? 'text' : 'password'} className={inputCls + ' pr-12'} value={p} onChange={(e) => setP(e.target.value)} placeholder="Masukkan kata sandi" autoComplete="current-password" />
                <button type="button" aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant">{show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button>
              </div>
            </Field>
            <Btn type="submit" className="w-full h-12" loading={busy}>Masuk</Btn>
            <p className="text-body-sm text-on-surface-variant text-center">Lupa kata sandi? Hubungi admin sekolah.</p>
          </form>
        )}
        {step !== 'cred' && (
          <form onSubmit={verify} className="space-y-5">
            <div><h1 id="h" className="text-headline-md">Verifikasi Dua Langkah</h1><p className="text-body-md text-on-surface-variant mt-1">Masukkan kode 6 digit dari aplikasi autentikator Anda.</p></div>
            {step === 'enroll' && (
              <div className="space-y-2">
                <Notice tone="blue">Akun admin wajib memakai verifikasi dua langkah. Pindai kode QR dengan aplikasi autentikator, lalu masukkan kode 6 digit.</Notice>
                {qr && <img src={qr} alt="Kode QR autentikator" className="w-44 h-44 mx-auto" />}
                {secret && <p className="text-body-sm text-center text-on-surface-variant break-all">Kunci manual: <code>{secret}</code></p>}
              </div>
            )}
            {err && <Notice tone="red">{err}</Notice>}
            <Otp value={code} onChange={setCode} />
            <Btn type="submit" className="w-full h-12" loading={busy}>Verifikasi</Btn>
            <button type="button" onClick={back} className="block mx-auto text-label-lg text-primary-container hover:underline">Kembali ke halaman masuk</button>
          </form>
        )}
      </section>
    </main>
  );
}
export default function LoginPage() { return <Suspense><LoginInner /></Suspense>; }
