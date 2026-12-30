import type { Metadata } from 'next';
import { Appointments } from '@/views/Appointments';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Visits' };

export default function Page() {
  return <RoleGuard roles={['patient', 'doctor']}><Appointments /></RoleGuard>;
}
