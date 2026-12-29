import type { Metadata } from 'next';
import { Rewards } from '@/views/Rewards';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Rewards' };

export default function Page() {
  return <RoleGuard roles={['patient']}><Rewards /></RoleGuard>;
}
