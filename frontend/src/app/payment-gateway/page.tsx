import type { Metadata } from 'next';
import { PaymentGatewayPage } from '@/views/PaymentGateway';
import { RoleGuard } from '@/components/auth/RoleGuard';

export const metadata: Metadata = { title: 'Payment' };

export default function Page() {
  return <RoleGuard roles={['patient']}><PaymentGatewayPage /></RoleGuard>;
}
