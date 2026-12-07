'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
import { MeProvider, useGas } from '@/lib/hooks';
import type { Me } from '@/lib/types';
import { ErrorBox, Spinner } from './ui';

/** Proteksi route di klien hanya untuk UX. Keputusan akses sebenarnya ada di GAS dan RLS. */
export default function AuthGate({ children, allowMustChange }: { children: ReactNode; allowMustChange?: boolean }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sb = getSupabase();
    sb.auth.getSession().then(({ data }) => { if (!data.session) router.replace('/login'); else setReady(true); });
    const { data: sub } = sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') router.replace('/login'); });
    return () => sub.subscription.unsubscribe();
  }, [router]);

  const q = useGas<Me>('auth.me', {}, { enabled: ready, staleTime: 60_000 });
  const code = (q.error as { code?: string } | null)?.code;
  useEffect(() => {
    if (!q.isError) return;
    if (code === 'FORBIDDEN' || code === 'NOT_FOUND') getSupabase().auth.signOut().then(() => router.replace('/login?r=inactive'));
  }, [q.isError, code, router]);
  useEffect(() => {
    if (q.data?.mustChangePassword && !allowMustChange) router.replace('/ganti-sandi');
  }, [q.data, allowMustChange, router]);

  if (!ready || q.isLoading) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;
  if (q.isError) return <div className="min-h-screen flex items-center justify-center p-6"><div className="max-w-md w-full"><ErrorBox message={q.error.message} onRetry={() => q.refetch()} /></div></div>;
  if (!q.data) return null;
  if (q.data.mustChangePassword && !allowMustChange) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;
  return <MeProvider value={q.data}>{children}</MeProvider>;
}
