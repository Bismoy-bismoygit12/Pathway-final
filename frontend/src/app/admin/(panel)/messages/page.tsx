import type { Metadata } from 'next';
import { AdminMessages } from '@/views/admin/AdminMessages';

export const metadata: Metadata = { title: 'Admin · Contact messages' };

export default function Page() {
  return <AdminMessages />;
}
