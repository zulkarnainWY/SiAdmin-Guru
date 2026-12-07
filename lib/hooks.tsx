'use client';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { callGas } from './gas';
import type { Assignment, ClassRow, Me, Objective, Paged, Rec, Subject, Year } from './types';

type Opts = { enabled?: boolean; refetchInterval?: number | false; staleTime?: number };
export function useGas<T = Rec>(action: string, payload: Record<string, unknown> = {}, opts: Opts = {}) {
  return useQuery<T, Error>({
    queryKey: [action, payload],
    queryFn: () => callGas<T>(action, payload),
    enabled: opts.enabled ?? true,
    refetchInterval: opts.refetchInterval ?? false,
    staleTime: opts.staleTime ?? 15_000,
    retry: false,
  });
}
export function useGasMutation<T = Rec, P extends Record<string, unknown> = Record<string, unknown>>(action: string) {
  return useMutation<T, Error, P>({ mutationFn: (p) => callGas<T>(action, p) });
}
export function useInvalidate() {
  const qc = useQueryClient();
  return useCallback((...prefixes: string[]) => { prefixes.forEach((p) => qc.invalidateQueries({ queryKey: [p] })); }, [qc]);
}

// ---- Toast
type Toast = { id: number; msg: string; kind: 'ok' | 'err' };
const ToastCtx = createContext<(msg: string, kind?: 'ok' | 'err') => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, msg, kind }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 print:hidden" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`px-4 py-2.5 rounded-xl shadow-lg text-label-lg ${t.kind === 'ok' ? 'bg-inverse-surface text-inverse-on-surface' : 'bg-error text-on-error'}`}>{t.msg}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---- Sesi pengguna
const MeCtx = createContext<Me | null>(null);
export const MeProvider = MeCtx.Provider;
export function useMe(): Me {
  const m = useContext(MeCtx);
  if (!m) throw new Error('useMe dipakai di luar AuthGate');
  return m;
}
export const isStaffRole = (m: Me) => m.profile.role === 'guru';
export const canWriteTeaching = (m: Me) => m.profile.role === 'guru';

// ---- Data referensi umum
export const useYears = () => useGas<{ items: Year[] }>('year.list');
export const useSubjects = () => useGas<{ items: Subject[] }>('subject.list', {}, { staleTime: 60_000 });
export function useClasses(yearId?: string) { return useGas<{ items: ClassRow[] }>('class.list', yearId ? { yearId } : {}, { staleTime: 60_000 }); }
export function useAssignments(extra: Record<string, unknown> = {}) {
  const me = useMe();
  return useGas<{ items: Assignment[] }>('assignment.list', { yearId: me.activeYear?.id, ...extra }, { enabled: !!me.activeYear });
}
export const assignmentLabel = (a: Assignment) => `${a.subjectName ?? a.subjectCode ?? ''} · ${a.className ?? ''}`;
export function useAllObjectives(assignments: Assignment[] | undefined) {
  const ids = (assignments ?? []).map((a) => a.id);
  return useQuery<(Objective & { className?: string; subjectId?: string })[], Error>({
    queryKey: ['objective.list.all', ids],
    enabled: ids.length > 0,
    staleTime: 30_000,
    queryFn: async () => {
      const out: (Objective & { className?: string; subjectId?: string })[] = [];
      for (const a of assignments!) {
        const r = await callGas<{ items: Objective[] }>('objective.list', { assignmentId: a.id });
        r.items.forEach((o) => out.push({ ...o, assignmentId: a.id, className: a.className, subjectId: a.subjectId }));
      }
      return out;
    },
  });
}
export type { Paged };
