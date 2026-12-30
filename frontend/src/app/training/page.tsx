import type { Metadata } from 'next';
import { Training } from '@/views/Training';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Pathway training' };

export default function Page() {
  return <RoleGuard roles={['patient']}><Training /></RoleGuard>;
}
