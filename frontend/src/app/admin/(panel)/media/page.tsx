import type { Metadata } from 'next';
import { AdminMedia } from '@/views/admin/AdminMedia';

export const metadata: Metadata = { title: 'Admin · Media library' };

export default function Page() {
  return <AdminMedia />;
}
