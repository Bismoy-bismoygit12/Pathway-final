import type { Metadata } from 'next';
import { SubscriptionPage } from '@/views/Subscription';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Subscription' };

export default function Page() {
  return <RoleGuard roles={['patient']}><SubscriptionPage /></RoleGuard>;
}
