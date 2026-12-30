import type { Metadata } from 'next';
import { AdminPayments } from '@/views/admin/AdminPayments';

export const metadata: Metadata = { title: 'Admin · Payments' };

export default function Page() {
  return <AdminPayments />;
}
