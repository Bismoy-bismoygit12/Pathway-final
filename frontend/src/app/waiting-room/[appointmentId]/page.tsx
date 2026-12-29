import type { Metadata } from 'next';
import { WaitingRoom } from '@/views/WaitingRoom';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Waiting room' };

export default function Page() {
  return <RoleGuard roles={['patient', 'doctor']}><WaitingRoom /></RoleGuard>;
}
