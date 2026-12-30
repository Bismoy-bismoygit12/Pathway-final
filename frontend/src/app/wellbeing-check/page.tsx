import type { Metadata } from 'next';
import { WellbeingCheck } from '@/views/WellbeingCheck';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Wellbeing check' };

export default function Page() {
  return <RoleGuard roles={['patient']}><WellbeingCheck /></RoleGuard>;
}
