import type { Metadata } from 'next';
import { RelapseSupport } from '@/views/RelapseSupport';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Relapse support' };

export default function Page() {
  return <RoleGuard roles={['patient']}><RelapseSupport /></RoleGuard>;
}
