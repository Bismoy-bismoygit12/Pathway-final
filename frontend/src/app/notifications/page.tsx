import type { Metadata } from 'next';
import { NotificationsPage } from '@/views/NotificationsPage';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Notifications' };

export default function Page() {
  return <RoleGuard roles={['patient', 'doctor']}><NotificationsPage /></RoleGuard>;
}
