import type { Metadata } from 'next';
import { AdminReviews } from '@/views/admin/AdminReviews';

export const metadata: Metadata = { title: 'Admin · Doctor reviews' };

export default function Page() {
  return <AdminReviews />;
}
