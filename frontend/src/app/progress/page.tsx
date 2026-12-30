import type { Metadata } from 'next';
import { Progress } from '@/views/Progress';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Progress' };

export default function Page() {
  return <RoleGuard roles={['patient']}><Progress /></RoleGuard>;
}
