import type { Metadata } from 'next';
import { VideoCall } from '@/views/VideoCall';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Video visit' };

export default function Page() {
  return <RoleGuard roles={['patient', 'doctor']}><VideoCall /></RoleGuard>;
}
