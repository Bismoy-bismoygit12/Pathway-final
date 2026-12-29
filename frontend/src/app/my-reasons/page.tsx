import type { Metadata } from 'next';
import { MyReasons } from '@/views/MyReasons';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'My reasons' };

export default function Page() {
  return <RoleGuard roles={['patient']}><MyReasons /></RoleGuard>;
}
