import type { Metadata } from 'next';
import { MedicalReports } from '@/views/MedicalReports';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Medical reports' };

export default function Page() {
  return <RoleGuard roles={['patient']}><MedicalReports /></RoleGuard>;
}
