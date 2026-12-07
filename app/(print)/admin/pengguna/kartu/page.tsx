'use client';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, Printer } from 'lucide-react';
import { credStore } from '@/lib/credStore';
import { useGas } from '@/lib/hooks';
import { Btn, Notice } from '@/components/ui';
import type { Rec } from '@/lib/types';

function Inner() {
  const router = useRouter(); const sp = useSearchParams(); const only = sp.get('u')?.split(',').filter(Boolean);
  const st = useGas<Rec>('settings.get', {}, { staleTime: 60_000 });
  const list = credStore.all().filter((c) => !only || only.includes(c.username));
  return (
    <div className="min-h-screen bg-surface-container print:bg-white">
      <div className="no-print sticky top-0 z-20 bg-surface-container-lowest shadow-sm px-4 py-3 flex items-center gap-2">
        <Btn variant="soft" small onClick={() => router.back()}><ChevronLeft className="w-4 h-4" />Kembali</Btn><span className="flex-1 text-label-lg">Kartu Akun · {list.length} kartu</span>
        <Btn small disabled={!list.length} onClick={() => window.print()}><Printer className="w-4 h-4" />Cetak</Btn></div>
      <div className="max-w-[900px] mx-auto p-6 print:p-0">
        {list.length === 0 ? <Notice tone="amber">Tidak ada kata sandi sementara di memori. Kata sandi hanya tersedia sesaat setelah akun dibuat atau disetel ulang, dan hilang bila halaman dimuat ulang.</Notice> : (
          <div className="grid grid-cols-2 gap-4 print:gap-3">{list.map((c) => (
            <div key={c.username} className="bg-white border border-gray-400 rounded-lg p-4 break-inside-avoid text-black text-sm">
              <p className="font-bold">{st.data?.schoolName ?? 'SiAdmin Guru'}</p><p className="text-xs text-gray-600 mb-2">Kartu Akun</p>
              <p>Nama: <b>{c.name}</b></p><p>Username: <b>{c.username}</b></p><p>Kata Sandi Sementara: <b className="font-mono">{c.tempPassword}</b></p>
              <p className="text-xs mt-2 text-gray-700">Wajib diganti saat masuk pertama.</p></div>))}</div>)}
      </div>
    </div>
  );
}
export default function Kartu() { return <Suspense><Inner /></Suspense>; }
