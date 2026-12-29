import type { Metadata } from 'next';
import { AdminGateways } from '@/views/admin/AdminGateways';

export const metadata: Metadata = { title: 'Admin · Gateways' };

export default function Page() {
  return <AdminGateways />;
}
