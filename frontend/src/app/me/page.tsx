import type { Metadata } from 'next';
import { Profile } from '@/views/Profile';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Profile' };

export default function Page() {
  return <RoleGuard roles={['patient']}><Profile /></RoleGuard>;
}
