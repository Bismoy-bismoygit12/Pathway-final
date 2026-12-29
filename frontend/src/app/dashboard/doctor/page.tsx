import type { Metadata } from 'next';
import { DoctorDashboard } from '@/views/DoctorDashboard';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Doctor dashboard' };

export default function Page() {
  return <RoleGuard roles={['doctor']}><DoctorDashboard /></RoleGuard>;
}
