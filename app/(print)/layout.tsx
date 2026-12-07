import AuthGate from '@/components/AuthGate';

export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}
