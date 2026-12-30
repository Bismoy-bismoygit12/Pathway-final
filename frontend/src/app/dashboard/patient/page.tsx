import type { Metadata } from 'next';
import { Dashboard } from '@/views/Dashboard';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'My day' };

export default function Page() {
  return <RoleGuard roles={['patient']}><Dashboard /></RoleGuard>;
}
