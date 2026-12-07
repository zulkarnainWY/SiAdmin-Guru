'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, GraduationCap, Lock } from 'lucide-react';
import AuthGate from '@/components/AuthGate';
import { Btn, Field, inputCls, Notice, cx } from '@/components/ui';
import { getSupabase } from '@/lib/supabase';
import { callGas } from '@/lib/gas';
import { passwordStrength } from '@/lib/auth';

function Form() {
  const router = useRouter(); const qc = useQueryClient();
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const st = passwordStrength(a);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (a.length < 10) { setErr('Kata sandi minimal 10 karakter.'); return; }
    if (a !== b) { setErr('Kata sandi tidak sama.'); return; }
    setBusy(true);
    try {
      const r = await getSupabase().auth.updateUser({ password: a });
      if (r.error) { setErr('Kata sandi belum memenuhi ketentuan atau tidak boleh sama dengan sebelumnya.'); return; }
      await callGas('auth.passwordChanged');
      await qc.invalidateQueries({ queryKey: ['auth.me'] });
      router.replace('/');
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  const out = async () => { await getSupabase().auth.signOut(); router.replace('/login'); };
  return (
    <main className="min-h-screen bg-surface-container-low flex items-center justify-center p-6">
      <section className="w-full max-w-[440px] bg-surface-container-lowest rounded-[24px] p-10 shadow-card">
        <div className="flex items-center gap-3 mb-6"><span className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center"><GraduationCap className="w-5 h-5" /></span><h1 className="text-title-md font-bold">SiAdmin Guru</h1></div>
        <form onSubmit={submit} className="space-y-5" noValidate>
          <div className="flex items-center gap-2 bg-[#FEF3C7] text-[#92400E] rounded-xl px-4 py-3 text-body-md"><Lock className="w-4 h-4 shrink-0" aria-hidden />Demi keamanan, ganti kata sandi sementara Anda terlebih dahulu.</div>
          {err && <Notice tone="red">{err}</Notice>}
          <Field label="Kata sandi baru" htmlFor="a">
            <div className="relative">
              <input id="a" type={show ? 'text' : 'password'} className={inputCls + ' pr-12'} value={a} onChange={(e) => setA(e.target.value)} placeholder="Masukkan kata sandi baru" autoComplete="new-password" />
              <button type="button" aria-label={show ? 'Sembunyikan' : 'Tampilkan'} onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant">{show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button>
            </div>
            <div className="flex items-center gap-2 pt-1" aria-live="polite">
              <div className="flex gap-1 flex-1">{[1, 2, 3].map((i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full', st.level >= i ? (st.level === 1 ? 'bg-st-a' : st.level === 2 ? 'bg-st-i' : 'bg-st-h') : 'bg-surface-container')} />)}</div>
              <span className="text-body-sm text-on-surface-variant w-14">{st.label}</span>
            </div>
            <p className="text-body-sm text-on-surface-variant">Minimal 10 karakter</p>
          </Field>
          <Field label="Ulangi kata sandi baru" htmlFor="b"><input id="b" type={show ? 'text' : 'password'} className={inputCls} value={b} onChange={(e) => setB(e.target.value)} placeholder="Ulangi kata sandi baru" autoComplete="new-password" /></Field>
          <Btn type="submit" className="w-full h-12" loading={busy}>Simpan Kata Sandi</Btn>
        </form>
        <button type="button" onClick={out} className="block mx-auto mt-5 text-label-lg text-on-surface-variant hover:underline">Keluar</button>
      </section>
    </main>
  );
}
export default function GantiSandiPage() { return <AuthGate allowMustChange><Form /></AuthGate>; }
